from datetime import datetime
from typing import Any, List, Optional

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Request
from pymongo.errors import PyMongoError

from auth.utils import get_current_user
from .models import ProjectCreate, ProjectOut, ProjectUpdate, Role, TaskCreate, TaskUpdate

router = APIRouter()
DB_CONNECTION_ERROR = "Database connection failed. Check backend MongoDB configuration."


def _parse_project_id(project_id: str) -> ObjectId:
    if not ObjectId.is_valid(project_id):
        raise HTTPException(status_code=400, detail="Invalid project id")
    return ObjectId(project_id)


def _normalize_role(raw_role: Any) -> Optional[Role]:
    if isinstance(raw_role, Role):
        return raw_role

    if isinstance(raw_role, str):
        role_name = raw_role.strip()
        if not role_name:
            return None
        return Role(role=role_name)

    if not isinstance(raw_role, dict):
        return None

    role_name = str(raw_role.get("role", "")).strip()
    if not role_name:
        return None

    raw_skills = raw_role.get("skills")
    skills = [str(skill).strip() for skill in raw_skills if str(skill).strip()] if isinstance(raw_skills, list) else []
    experience_level = raw_role.get("experience_level")

    return Role(
        role=role_name,
        description=raw_role.get("description") or None,
        skills=skills,
        experience_level=str(experience_level).strip() if experience_level else None,
    )


def _normalize_roles(raw_roles: Any) -> List[Role]:
    if not isinstance(raw_roles, list):
        return []

    roles = []
    for raw_role in raw_roles:
        normalized_role = _normalize_role(raw_role)
        if normalized_role:
            roles.append(normalized_role)
    return roles


def _serialize_project(project: dict) -> Optional[ProjectOut]:
    project_id = project.get("_id") or project.get("id")
    if not project_id:
        return None

    created_at = project.get("created_at")
    if created_at == "":
        created_at = None

    budget = project.get("budget")
    priority = project.get("priority")

    return ProjectOut(
        id=str(project_id),
        name=str(project.get("name") or "Untitled Project"),
        description=str(project.get("description") or ""),
        required_roles=_normalize_roles(project.get("required_roles")),
        constraints=project.get("constraints") or None,
        timeline=project.get("timeline") or None,
        budget=str(budget).strip() if budget else None,
        priority=str(priority).strip() if priority else "medium",
        department=project.get("department") or None,
        created_by_user_id=str(project.get("created_by_user_id")) if project.get("created_by_user_id") else None,
        created_by_name=project.get("created_by_name") or None,
        created_by_email=project.get("created_by_email") or None,
        created_at=created_at,
    )


def _assert_project_owner(project: dict, current_user: dict):
    owner_user_id = str(project.get("created_by_user_id") or "")
    owner_email = str(project.get("created_by_email") or "").strip().lower()
    current_user_id = str(current_user.get("_id"))
    current_user_email = str(current_user.get("email") or "").strip().lower()

    if owner_user_id:
        if owner_user_id != current_user_id:
            raise HTTPException(status_code=403, detail="Only the project maker can edit this project")
        return

    if owner_email:
        if owner_email != current_user_email:
            raise HTTPException(status_code=403, detail="Only the project maker can edit this project")
        return

    raise HTTPException(status_code=403, detail="This project has no registered maker, so it cannot be edited")


@router.get("/", response_model=List[ProjectOut])
async def get_projects(request: Request):
    try:
        db = request.app.mongodb["projects"]
        projects = await db.find().to_list(1000)
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    result = []
    for project in projects:
        serialized_project = _serialize_project(project)
        if serialized_project:
            result.append(serialized_project)
    return result


@router.get("/mine", response_model=List[ProjectOut])
async def get_my_projects(request: Request):
    current_user = await get_current_user(request)

    try:
        db = request.app.mongodb["projects"]
        projects = await db.find(
            {
                "$or": [
                    {"created_by_user_id": str(current_user["_id"])},
                    {"created_by_email": current_user.get("email")},
                ]
            }
        ).to_list(1000)
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    result = []
    for project in projects:
        serialized_project = _serialize_project(project)
        if serialized_project:
            result.append(serialized_project)
    return result


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: str, request: Request):
    try:
        db = request.app.mongodb["projects"]
        project = await db.find_one({"_id": _parse_project_id(project_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    serialized_project = _serialize_project(project)
    if not serialized_project:
        raise HTTPException(status_code=500, detail="Project data is invalid")

    return serialized_project


@router.post("/", response_model=ProjectOut)
async def create_project(project: ProjectCreate, request: Request):
    current_user = await get_current_user(request)
    project_data = project.model_dump()
    project_data["created_at"] = datetime.utcnow()
    project_data["priority"] = project_data.get("priority") or "medium"
    project_data["created_by_user_id"] = str(current_user["_id"])
    project_data["created_by_name"] = current_user.get("name")
    project_data["created_by_email"] = current_user.get("email")

    try:
        db = request.app.mongodb["projects"]
        result = await db.insert_one(project_data)
        project_data["_id"] = result.inserted_id
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    try:
        await request.app.mongodb["audit_logs"].insert_one(
            {
                "action": "create_project",
                "project_id": str(result.inserted_id),
                "user_id": str(current_user["_id"]),
                "timestamp": datetime.utcnow(),
            }
        )
    except Exception:
        pass

    serialized_project = _serialize_project(project_data)
    if not serialized_project:
        raise HTTPException(status_code=500, detail="Project data is invalid")

    return serialized_project


@router.put("/{project_id}", response_model=ProjectOut)
async def update_project(project_id: str, project: ProjectUpdate, request: Request):
    current_user = await get_current_user(request)
    update_data = {key: value for key, value in project.model_dump(exclude_unset=True).items() if value is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    try:
        db = request.app.mongodb["projects"]
        existing_project = await db.find_one({"_id": _parse_project_id(project_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if not existing_project:
        raise HTTPException(status_code=404, detail="Project not found")

    _assert_project_owner(existing_project, current_user)

    try:
        result = await db.update_one({"_id": _parse_project_id(project_id)}, {"$set": update_data})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        await request.app.mongodb["audit_logs"].insert_one(
            {
                "action": "update_project",
                "project_id": project_id,
                "user_id": str(current_user["_id"]),
                "timestamp": datetime.utcnow(),
            }
        )
    except Exception:
        pass

    try:
        updated_project = await db.find_one({"_id": _parse_project_id(project_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    serialized_project = _serialize_project(updated_project)
    if not serialized_project:
        raise HTTPException(status_code=500, detail="Project data is invalid")

    return serialized_project


@router.delete("/{project_id}")
async def delete_project(project_id: str, request: Request):
    current_user = await get_current_user(request)

    try:
        db = request.app.mongodb["projects"]
        existing_project = await db.find_one({"_id": _parse_project_id(project_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if not existing_project:
        raise HTTPException(status_code=404, detail="Project not found")

    _assert_project_owner(existing_project, current_user)

    try:
        result = await db.delete_one({"_id": _parse_project_id(project_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        await request.app.mongodb["audit_logs"].insert_one(
            {
                "action": "delete_project",
                "project_id": project_id,
                "user_id": str(current_user["_id"]),
                "timestamp": datetime.utcnow(),
            }
        )
    except Exception:
        pass

    return {"message": "Project deleted successfully"}

# --- Task Routes ---
def _parse_task_id(task_id: str) -> ObjectId:
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task id")
    return ObjectId(task_id)

@router.get("/{project_id}/tasks")
async def get_project_tasks(project_id: str, request: Request):
    try:
        db = request.app.mongodb["project_tasks"]
        tasks = await db.find({"project_id": project_id}).to_list(1000)
        for task in tasks:
            task["id"] = str(task["_id"])
            del task["_id"]
        return tasks
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

@router.post("/{project_id}/tasks")
async def create_task(project_id: str, task: TaskCreate, request: Request):
    db = request.app.mongodb["project_tasks"]
    task_data = task.model_dump()
    task_data["project_id"] = project_id
    task_data["created_at"] = datetime.utcnow()
    result = await db.insert_one(task_data)
    task_data["id"] = str(result.inserted_id)
    return task_data

@router.put("/tasks/{task_id}")
async def update_task(task_id: str, task: TaskUpdate, request: Request):
    db = request.app.mongodb["project_tasks"]
    update_data = {k: v for k, v in task.model_dump(exclude_unset=True).items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.update_one({"_id": _parse_task_id(task_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    
    updated_task = await db.find_one({"_id": _parse_task_id(task_id)})
    updated_task["id"] = str(updated_task["_id"])
    del updated_task["_id"]
    return updated_task

@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, request: Request):
    db = request.app.mongodb["project_tasks"]
    result = await db.delete_one({"_id": _parse_task_id(task_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}
