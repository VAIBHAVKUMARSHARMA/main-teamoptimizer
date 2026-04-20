from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext
from typing import Optional
from datetime import datetime

# Use PBKDF2-SHA256 for local stability. The current passlib+bcrypt combo in this
# environment raises at runtime during registration.
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

class UserInDB(BaseModel):
    id: Optional[str] = None
    name: str
    email: EmailStr
    hashed_password: str
    created_at: Optional[datetime] = None

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    created_at: datetime

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class RegisterResponse(AuthResponse):
    user: UserOut

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not hashed_password:
        return False

    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        return False
