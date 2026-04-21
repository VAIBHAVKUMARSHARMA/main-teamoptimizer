import asyncio
import json
import logging
import os
import re
from typing import Any, Dict, List, Optional, Tuple

import google.generativeai as genai
from fastapi import APIRouter, HTTPException, Request
from bson import ObjectId
from datetime import datetime

from .models import (
    GapItem,
    TeamSuggestion,
    SuggestedMember,
)

logger = logging.getLogger(__name__)
router = APIRouter()
ROLE_TITLE_STOP_WORDS = {
    "developer",
    "engineer",
    "specialist",
    "manager",
    "lead",
    "senior",
    "junior",
    "mid",
    "level",
    "dev",
}
LEVEL_RANKINGS = {
    "junior": 1,
    "mid": 2,
    "mid-level": 2,
    "senior": 3,
    "lead": 4,
}

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
GEMINI_MODEL = None

if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        GEMINI_MODEL = genai.GenerativeModel(GEMINI_MODEL_NAME)
    except Exception as exc:  # pragma: no cover
        logger.error("Failed to initialize Gemini model: %s", exc)
        GEMINI_MODEL = None


def _normalize(text: str) -> str:
    return (text or "").strip().lower()


def _tokenize(text: str) -> List[str]:
    return [
        token
        for token in re.findall(r"[a-z0-9]+", _normalize(text))
        if token and token not in ROLE_TITLE_STOP_WORDS
    ]


def _dedupe_text(values: List[str]) -> List[str]:
    ordered: List[str] = []
    seen = set()
    for value in values:
        cleaned = str(value).strip()
        normalized = _normalize(cleaned)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        ordered.append(cleaned)
    return ordered


def _level_rank(level: str) -> int:
    return LEVEL_RANKINGS.get(_normalize(level), 0)


def _skill_name_matches(required_skill: str, employee_skill_name: str) -> bool:
    required_norm = _normalize(required_skill)
    employee_norm = _normalize(employee_skill_name)
    if not required_norm or not employee_norm:
        return False
    if required_norm == employee_norm:
        return True

    required_tokens = set(_tokenize(required_norm))
    employee_tokens = set(_tokenize(employee_norm))
    if required_tokens and employee_tokens and (
        required_tokens.issubset(employee_tokens) or employee_tokens.issubset(required_tokens)
    ):
        return True

    if len(required_norm) >= 4 and required_norm in employee_norm:
        return True
    if len(employee_norm) >= 4 and employee_norm in required_norm:
        return True

    return False


def _build_role_requirement(role_entry: Any) -> Dict[str, Any]:
    if isinstance(role_entry, dict) and "required_skills" in role_entry and "explicit_skills" in role_entry:
        return role_entry

    if isinstance(role_entry, str):
        role_name = role_entry.strip()
        raw_skills = []
        description = ""
        experience_level = ""
    elif isinstance(role_entry, dict):
        role_name = str(role_entry.get("role", "")).strip()
        raw_skills = role_entry.get("skills") if isinstance(role_entry.get("skills"), list) else []
        description = str(role_entry.get("description") or "").strip()
        experience_level = str(role_entry.get("experience_level") or "").strip()
    else:
        role_name = ""
        raw_skills = []
        description = ""
        experience_level = ""

    explicit_skills = _dedupe_text([str(skill).strip() for skill in raw_skills if str(skill).strip()])
    required_skills = explicit_skills or ([role_name] if role_name else [])

    return {
        "role": role_name,
        "description": description,
        "experience_level": experience_level,
        "explicit_skills": bool(explicit_skills),
        "required_skills": required_skills,
    }


def _missing_required_skills(required_skills: List[str], matched_skills: List[str]) -> List[str]:
    missing = []
    for required_skill in required_skills:
        if not any(_skill_name_matches(required_skill, matched_skill) for matched_skill in matched_skills):
            missing.append(required_skill)
    return missing


def _skill_match_score(role_entry: Any, emp_skills: List[Dict]) -> Tuple[float, List[str]]:
    role_requirement = _build_role_requirement(role_entry)
    required_skills = role_requirement["required_skills"]
    if not required_skills:
        return 0.0, []

    matched_required_count = 0
    matched_skills: List[str] = []
    matched_levels: List[int] = []

    for required_skill in required_skills:
        best_skill_name = ""
        best_skill_level = -1
        for skill in emp_skills:
            if not isinstance(skill, dict):
                continue

            skill_name = str(skill.get("name", "")).strip()
            if not _skill_name_matches(required_skill, skill_name):
                continue

            skill_level = _level_rank(skill.get("level", ""))
            if skill_level > best_skill_level:
                best_skill_name = skill_name
                best_skill_level = skill_level

        if best_skill_name:
            matched_required_count += 1
            matched_skills.append(best_skill_name)
            matched_levels.append(best_skill_level)

    if matched_required_count == 0:
        return 0.0, []

    coverage_score = matched_required_count / len(required_skills)
    score = coverage_score

    required_level_rank = _level_rank(role_requirement["experience_level"])
    if matched_levels:
        best_matched_level = max(matched_levels)
        if required_level_rank:
            if best_matched_level >= required_level_rank:
                score += 0.15
            elif best_matched_level == required_level_rank - 1:
                score += 0.05
        else:
            score += 0.05 * coverage_score

    return min(round(score, 4), 1.0), _dedupe_text(matched_skills)


def _detect_gaps(required_roles: List[Dict], employees: List[Dict]) -> List[GapItem]:
    gaps: List[GapItem] = []
    for entry in required_roles:
        role_requirement = _build_role_requirement(entry)
        role = role_requirement["role"] or "Unspecified role"
        best_score = 0.0
        best_matched_skills: List[str] = []
        for emp in employees:
            score, matched_skills = _skill_match_score(role_requirement, emp.get("skills", []))
            if score > best_score:
                best_score = score
                best_matched_skills = matched_skills

        missing_skills = _missing_required_skills(
            role_requirement["required_skills"], best_matched_skills
        )
        if best_score == 0.0:
            gaps.append(
                GapItem(
                    role=role,
                    reason="No available employee matched the required skills for this role.",
                    suggested_skills=role_requirement["required_skills"],
                )
            )
        elif role_requirement["explicit_skills"] and missing_skills:
            gaps.append(
                GapItem(
                    role=role,
                    reason=(
                        f"The best available match only covers "
                        f"{len(role_requirement['required_skills']) - len(missing_skills)} "
                        f"of {len(role_requirement['required_skills'])} required skills."
                    ),
                    suggested_skills=missing_skills,
                )
            )
    return gaps


def _extract_json(text: str) -> str:
    text = text.strip()
    if text.startswith("```"):
        first_line_break = text.find("\n")
        if first_line_break != -1:
            text = text[first_line_break + 1 :]
        if text.endswith("```"):
            text = text[:-3]
    return text.strip()


async def _call_gemini(prompt: str) -> Optional[Dict]:
    if not GEMINI_MODEL:
        return None

    loop = asyncio.get_running_loop()

    def _generate():
        return GEMINI_MODEL.generate_content(
            prompt,
            generation_config={
                "temperature": 0.4,
                "max_output_tokens": 1024,
                "response_mime_type": "application/json",
            },
        )

    try:
        response = await loop.run_in_executor(None, _generate)
        text = getattr(response, "text", None)
        if not text:
            parts = [p.text for p in getattr(response, "candidates", []) if p.content.parts]
            text = "".join(parts)
        if not text:
            return None
        json_text = _extract_json(text)
        return json.loads(json_text)
    except Exception as exc:
        logger.warning("Gemini optimization failed: %s", exc)
        return None


def _heuristic_team(project: Dict, employees: List[Dict]) -> Dict:
    required_roles = [_build_role_requirement(entry) for entry in project.get("required_roles", [])]
    suggestions: List[SuggestedMember] = []
    used: set = set()
    for role_requirement in required_roles:
        role_name = role_requirement["role"]
        best_emp = None
        best_score = -1.0
        best_skills: List[str] = []
        for emp in employees:
            score, matched = _skill_match_score(role_requirement, emp.get("skills", []))
            if str(emp["_id"]) in used and len(employees) >= len(required_roles):
                score -= 0.5
            if score > best_score:
                best_emp = emp
                best_score = score
                best_skills = matched
        if best_emp and best_score > 0:
            used.add(str(best_emp["_id"]))
            suggestions.append(
                {
                    "employee_id": str(best_emp["_id"]),
                    "name": best_emp.get("name", "Unknown"),
                    "role": role_name,
                    "match_score": max(0.0, round(best_score, 3)),
                    "matched_skills": best_skills,
                }
            )
    description = _normalize(project.get("description", ""))
    ideas: List[str] = []
    if "ai" in description or "ml" in description:
        ideas.append("Add an MLOps engineer to streamline model deployment.")
    if "frontend" in description or "ui" in description:
        ideas.append("Include a UI/UX designer to refine user experience.")
    if "backend" in description or "api" in description:
        ideas.append("Consider a DevOps engineer to strengthen CI/CD pipelines.")
    if not ideas:
        ideas.append("Team composition looks solid. Encourage cross-training to cover smaller gaps.")

    return {
        "members": suggestions,
        "gaps": [
            gap.model_dump() for gap in _detect_gaps(project.get("required_roles", []), employees)
        ],
        "ideas": ideas,
    }


def _find_role_requirement(
    project_roles: List[Dict[str, Any]], member: Dict[str, Any], index: int
) -> Dict[str, Any]:
    requested_role = _normalize(member.get("role", ""))
    if requested_role:
        for role_requirement in project_roles:
            if _normalize(role_requirement.get("role", "")) == requested_role:
                return role_requirement

    if index < len(project_roles):
        return project_roles[index]

    return _build_role_requirement(member.get("role", ""))


def _merge_gap_lists(primary: List[GapItem], secondary: List[GapItem]) -> List[GapItem]:
    merged: List[GapItem] = []
    seen = set()
    for gap in primary + secondary:
        signature = (
            _normalize(gap.role),
            _normalize(gap.reason),
            tuple(_normalize(skill) for skill in gap.suggested_skills),
        )
        if signature in seen:
            continue
        seen.add(signature)
        merged.append(gap)
    return merged


def _post_process_members(
    members: List[Dict], employees: List[Dict], project_roles: List[Dict[str, Any]]
) -> List[Dict]:
    employees_by_id = {str(emp["_id"]): emp for emp in employees}
    employees_by_name = {emp.get("name"): emp for emp in employees}
    processed = []
    for idx, member in enumerate(members or []):
        emp = None
        if "employee_id" in member:
            emp = employees_by_id.get(str(member["employee_id"]))
        if not emp and member.get("name"):
            emp = employees_by_name.get(member["name"])
        if not emp:
            continue

        role_requirement = _find_role_requirement(project_roles, member, idx)
        role = role_requirement.get("role") or member.get("role") or ""
        match_score, matched_skills = _skill_match_score(role_requirement, emp.get("skills", []))
        if match_score <= 0:
            continue

        processed.append(
            {
                "employee_id": str(emp["_id"]),
                "name": emp.get("name", "Unknown"),
                "role": role,
                "match_score": round(float(match_score), 3),
                "matched_skills": matched_skills,
            }
        )
    return processed


@router.post("/{project_id}")
async def optimize(project_id: str, request: Request):
    db = request.app.mongodb
    project = None
    # Try by ObjectId
    try:
        project = await db["projects"].find_one({"_id": ObjectId(project_id)})
    except Exception:
        project = None
    # Fallbacks: string _id, explicit id field, or name (as a last resort)
    if not project:
        project = await db["projects"].find_one(
            {"$or": [{"_id": project_id}, {"id": project_id}, {"name": project_id}]}
        )
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    employees = await db["employees"].find().to_list(1000)

    project_roles = [_build_role_requirement(entry) for entry in project.get("required_roles", [])]

    gemini_payload = None
    if GEMINI_MODEL:
        context = {
            "project": {
                "id": str(project["_id"]),
                "name": project.get("name"),
                "description": project.get("description"),
                "required_roles": project_roles,
                "constraints": project.get("constraints"),
            },
            "employees": [
                {
                    "id": str(emp["_id"]),
                    "name": emp.get("name"),
                    "email": emp.get("email"),
                    "skills": emp.get("skills", []),
                    "gender": emp.get("gender"),
                    "department": emp.get("department"),
                }
                for emp in employees
            ],
        }
        prompt = (
            "You are an expert engineering manager. Based on the following JSON data, "
            "select the best team to satisfy the project roles. IMPORTANT: Only choose employees from the list. "
            "Prioritize each role's required_skills when matching employees. Treat the role title as a label, not the main skill key. "
            "Return JSON with keys: team (array of members with employee_id, name, role, match_score between 0 and 1, matched_skills array), "
            "gaps (array with role, reason, suggested_skills array), and ideas (array of short strategic suggestions). "
            "If no employee fits a role, include the role in gaps. Do not add explanations outside the JSON.\n\n"
            f"Context JSON:\n{json.dumps(context, indent=2)}"
        )
        gemini_payload = await _call_gemini(prompt)

    heuristic_gaps = _detect_gaps(project.get("required_roles", []), employees)

    if gemini_payload:
        members = _post_process_members(gemini_payload.get("team"), employees, project_roles)
        gaps_payload = gemini_payload.get("gaps") if isinstance(gemini_payload.get("gaps"), list) else []
        model_gaps = []
        for gap in gaps_payload:
            raw_suggested_skills = gap.get("suggested_skills")
            suggested_skills = (
                [str(skill).strip() for skill in raw_suggested_skills if str(skill).strip()]
                if isinstance(raw_suggested_skills, list)
                else []
            )
            model_gaps.append(
                GapItem(
                    role=gap.get("role", ""),
                    reason=gap.get("reason", "Gap detected"),
                    suggested_skills=suggested_skills,
                )
            )
        ideas = [idea for idea in gemini_payload.get("ideas", []) if idea]
        gaps = _merge_gap_lists(heuristic_gaps, model_gaps)
        data = {"members": members, "gaps": [g.model_dump() for g in gaps], "ideas": ideas}
    else:
        data = _heuristic_team(project, employees)

    return TeamSuggestion(
        project_id=str(project["_id"]),
        team_name=f"{project.get('name', 'Project')} - AI Suggested Team",
        members=[SuggestedMember(**member) for member in data["members"]],
        gaps=[GapItem(**gap) for gap in data["gaps"]],
        ideas=data["ideas"],
        generated_at=datetime.utcnow(),
    )


@router.post("/{project_id}/accept")
async def accept_team(project_id: str, request: Request):
    try:
        # Robust parsing and validation
        try:
            payload = await request.json()
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid JSON body")
        if not isinstance(payload, dict):
            raise HTTPException(status_code=400, detail="Request body must be an object")

        team_name_raw = payload.get("team_name") or "AI Suggested Team"
        team_name = str(team_name_raw).strip() or "AI Suggested Team"

        members_in = payload.get("members")
        if not isinstance(members_in, list) or len(members_in) == 0:
            raise HTTPException(status_code=400, detail="members list is required")

        # Normalize members to a stable schema
        members: List[Dict] = []
        for idx, m in enumerate(members_in):
            if not isinstance(m, dict):
                raise HTTPException(status_code=400, detail=f"members[{idx}] must be an object")
            name = str(m.get("name") or "").strip()
            role = str(m.get("role") or "").strip()
            if not name or not role:
                raise HTTPException(status_code=400, detail=f"members[{idx}] must include non-empty name and role")
            employee_id = m.get("employee_id")
            employee_id = str(employee_id) if employee_id is not None else None
            match_score = m.get("match_score") or 0.0
            try:
                match_score = float(match_score)
            except Exception:
                match_score = 0.0
            matched_skills = m.get("matched_skills") or []
            if not isinstance(matched_skills, list):
                matched_skills = []
            matched_skills = [str(s) for s in matched_skills if s]
            members.append({
                "employee_id": employee_id,
                "name": name,
                "role": role,
                "match_score": match_score,
                "matched_skills": matched_skills
            })

        db = request.app.mongodb
        project = None
        try:
            project = await db["projects"].find_one({"_id": ObjectId(project_id)})
        except Exception:
            project = None
        if not project:
            project = await db["projects"].find_one(
                {"$or": [{"_id": project_id}, {"id": project_id}, {"name": project_id}]}
            )
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")

        team_doc = {
            "project_id": str(project["_id"]),
            "team_name": team_name,
            "members": members,
            "created_at": datetime.utcnow(),
        }
        try:
            result = await db["teams"].insert_one(team_doc)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Failed to save team: {exc}")
        return {"ok": True, "team_id": str(result.inserted_id)}
    except HTTPException:
        # Re-raise FastAPI HTTPExceptions as-is
        raise
    except Exception as exc:
        # Catch-all to prevent bare 500s without message
        raise HTTPException(status_code=500, detail=f"Unexpected error saving team: {exc}")

@router.get("/teams")
async def get_all_teams(request: Request):
    db = request.app.mongodb
    try:
        teams = await db["teams"].find().sort("created_at", -1).to_list(1000)
        for team in teams:
            team["_id"] = str(team["_id"])
        return teams
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to fetch teams: {exc}")
