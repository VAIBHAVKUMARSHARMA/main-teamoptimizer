from fastapi import APIRouter, HTTPException, Request
from .models import EmployeeCreate, EmployeeUpdate, EmployeeOut, Skill
from bson import ObjectId
from datetime import datetime
from typing import Any, List, Optional
from pymongo.errors import PyMongoError

router = APIRouter()
DB_CONNECTION_ERROR = "Database connection failed. Check backend MONGODB_URL credentials."

def _normalize_skills(raw_skills: Any) -> List[Skill]:
    if not isinstance(raw_skills, list):
        return []

    normalized_skills = []
    for raw_skill in raw_skills:
        if isinstance(raw_skill, Skill):
            normalized_skills.append(raw_skill)
            continue

        if isinstance(raw_skill, str):
            skill_name = raw_skill.strip()
            if skill_name:
                normalized_skills.append(Skill(name=skill_name))
            continue

        if isinstance(raw_skill, dict):
            skill_name = str(raw_skill.get("name", "")).strip()
            if not skill_name:
                continue

            skill_level = raw_skill.get("level")
            normalized_skills.append(
                Skill(
                    name=skill_name,
                    level=str(skill_level).strip() if skill_level else None,
                )
            )

    return normalized_skills

def _serialize_employee(employee: dict) -> Optional[EmployeeOut]:
    employee_id = employee.get("_id") or employee.get("id")
    if not employee_id:
        return None

    created_at = employee.get("created_at")
    if created_at == "":
        created_at = None

    return EmployeeOut(
        id=str(employee_id),
        name=str(employee.get("name") or "Unknown"),
        email=str(employee.get("email") or ""),
        skills=_normalize_skills(employee.get("skills")),
        gender=employee.get("gender") or None,
        department=employee.get("department") or None,
        status=str(employee.get("status") or "active"),
        created_at=created_at,
    )

def _parse_employee_id(employee_id: str) -> ObjectId:
    if not ObjectId.is_valid(employee_id):
        raise HTTPException(status_code=400, detail="Invalid employee id")
    return ObjectId(employee_id)

@router.get("/", response_model=List[EmployeeOut])
async def get_employees(request: Request):
    try:
        db = request.app.mongodb["employees"]
        employees = await db.find().to_list(1000)
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    result = []
    for emp in employees:
        serialized_employee = _serialize_employee(emp)
        if serialized_employee:
            result.append(serialized_employee)
    return result

@router.get("/{employee_id}", response_model=EmployeeOut)
async def get_employee(employee_id: str, request: Request):
    try:
        db = request.app.mongodb["employees"]
        employee = await db.find_one({"_id": _parse_employee_id(employee_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    serialized_employee = _serialize_employee(employee)
    if not serialized_employee:
        raise HTTPException(status_code=500, detail="Employee data is invalid")

    return serialized_employee

@router.post("/", response_model=EmployeeOut)
async def create_employee(employee: EmployeeCreate, request: Request):
    employee_data = employee.model_dump()
    employee_data["created_at"] = datetime.utcnow()
    employee_data["status"] = employee_data.get("status") or "active"

    try:
        db = request.app.mongodb["employees"]
        result = await db.insert_one(employee_data)
        employee_data["_id"] = result.inserted_id
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc
    
    # Audit log (optional)
    try:
        await request.app.mongodb["audit_logs"].insert_one({
            "action": "create_employee",
            "employee_id": str(result.inserted_id),
            "timestamp": datetime.utcnow()
        })
    except:
        pass  # Skip audit log if it fails
    
    serialized_employee = _serialize_employee(employee_data)
    if not serialized_employee:
        raise HTTPException(status_code=500, detail="Employee data is invalid")

    return serialized_employee

@router.put("/{employee_id}", response_model=EmployeeOut)
async def update_employee(employee_id: str, employee: EmployeeUpdate, request: Request):
    update_data = {k: v for k, v in employee.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    try:
        db = request.app.mongodb["employees"]
        result = await db.update_one(
            {"_id": _parse_employee_id(employee_id)},
            {"$set": update_data}
        )
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Audit log (optional)
    try:
        await request.app.mongodb["audit_logs"].insert_one({
            "action": "update_employee",
            "employee_id": employee_id,
            "timestamp": datetime.utcnow()
        })
    except:
        pass  # Skip audit log if it fails
    
    # Return updated employee
    try:
        updated_employee = await db.find_one({"_id": _parse_employee_id(employee_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    serialized_employee = _serialize_employee(updated_employee)
    if not serialized_employee:
        raise HTTPException(status_code=500, detail="Employee data is invalid")

    return serialized_employee

@router.delete("/{employee_id}")
async def delete_employee(employee_id: str, request: Request):
    try:
        db = request.app.mongodb["employees"]
        result = await db.delete_one({"_id": _parse_employee_id(employee_id)})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Audit log (optional)
    try:
        await request.app.mongodb["audit_logs"].insert_one({
            "action": "delete_employee",
            "employee_id": employee_id,
            "timestamp": datetime.utcnow()
        })
    except:
        pass  # Skip audit log if it fails
    
    return {"message": "Employee deleted successfully"} 
