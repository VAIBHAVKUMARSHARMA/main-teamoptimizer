from fastapi import APIRouter, HTTPException, Request
from .models import UserCreate, UserLogin, UserOut, AuthResponse, RegisterResponse, hash_password, verify_password
from datetime import datetime, timedelta
from jose import jwt
import os
from pymongo.errors import PyMongoError

router = APIRouter()

SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
DB_CONNECTION_ERROR = "Database connection failed. Check backend MongoDB configuration."

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

@router.post("/register", response_model=RegisterResponse)
async def register(user: UserCreate, request: Request):
    try:
        db = request.app.mongodb["users"]
        existing_user = await db.find_one({"email": user.email})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    try:
        user_data = {
            "name": user.name,
            "email": user.email,
            "hashed_password": hash_password(user.password),
            "created_at": datetime.utcnow()
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Password hashing failed during registration") from exc

    try:
        result = await db.insert_one(user_data)
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc
    
    # Audit log
    try:
        await request.app.mongodb["audit_logs"].insert_one({
            "action": "user_register",
            "user_id": str(result.inserted_id),
            "timestamp": datetime.utcnow()
        })
    except PyMongoError:
        pass

    created_user = UserOut(
        id=str(result.inserted_id),
        name=user_data["name"],
        email=user_data["email"],
        created_at=user_data["created_at"],
    )
    access_token = create_access_token(data={"sub": str(result.inserted_id)})
    return RegisterResponse(access_token=access_token, token_type="bearer", user=created_user)

@router.post("/login", response_model=AuthResponse)
async def login(user: UserLogin, request: Request):
    try:
        db = request.app.mongodb["users"]
        user_data = await db.find_one({"email": user.email})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if not user_data or not verify_password(user.password, user_data["hashed_password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create access token
    access_token = create_access_token(data={"sub": str(user_data["_id"])})
    
    # Audit log
    try:
        await request.app.mongodb["audit_logs"].insert_one({
            "action": "user_login",
            "user_id": str(user_data["_id"]),
            "timestamp": datetime.utcnow()
        })
    except PyMongoError:
        pass
    
    return AuthResponse(access_token=access_token, token_type="bearer")

@router.get("/audit-logs")
async def get_audit_logs(request: Request):
    try:
        db = request.app.mongodb["audit_logs"]
        logs = await db.find().sort("timestamp", -1).limit(100).to_list(100)
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc
    return logs 
