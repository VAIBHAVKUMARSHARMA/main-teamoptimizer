from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class Role(BaseModel):
    role: str
    description: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    experience_level: Optional[str] = None

class ProjectInDB(BaseModel):
    id: Optional[str] = None
    name: str
    description: str
    required_roles: List[Role] = Field(default_factory=list)
    constraints: Optional[str] = None
    timeline: Optional[str] = None
    budget: Optional[str] = None
    priority: Optional[str] = "medium"
    department: Optional[str] = None
    created_by_user_id: Optional[str] = None
    created_by_name: Optional[str] = None
    created_by_email: Optional[str] = None
    created_at: Optional[datetime] = None

class ProjectCreate(BaseModel):
    name: str
    description: str
    required_roles: List[Role] = Field(default_factory=list)
    constraints: Optional[str] = None
    timeline: Optional[str] = None
    budget: Optional[str] = None
    priority: Optional[str] = "medium"
    department: Optional[str] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    required_roles: Optional[List[Role]] = None
    constraints: Optional[str] = None
    timeline: Optional[str] = None
    budget: Optional[str] = None
    priority: Optional[str] = None
    department: Optional[str] = None

class ProjectOut(BaseModel):
    id: str
    name: str
    description: str
    required_roles: List[Role] = Field(default_factory=list)
    constraints: Optional[str] = None
    timeline: Optional[str] = None
    budget: Optional[str] = None
    priority: Optional[str] = "medium"
    department: Optional[str] = None
    created_by_user_id: Optional[str] = None
    created_by_name: Optional[str] = None
    created_by_email: Optional[str] = None
    created_at: Optional[datetime] = None

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    status: str = "todo"
    assignee_id: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    assignee_id: Optional[str] = None
