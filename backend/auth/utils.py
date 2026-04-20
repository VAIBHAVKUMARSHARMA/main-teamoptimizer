import os

from bson import ObjectId
from fastapi import HTTPException, Request
from jose import JWTError, jwt
from pymongo.errors import PyMongoError

SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key")
ALGORITHM = "HS256"
DB_CONNECTION_ERROR = "Database connection failed. Check backend MongoDB configuration."


def extract_bearer_token(request: Request) -> str:
    auth_header = request.headers.get("Authorization", "").strip()
    scheme, _, token = auth_header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Authentication required")
    return token


async def get_current_user(request: Request) -> dict:
    token = extract_bearer_token(request)

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid authentication token") from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid authentication token")

    try:
        db = request.app.mongodb["users"]
        if ObjectId.is_valid(user_id):
            user = await db.find_one({"_id": ObjectId(user_id)})
        else:
            user = await db.find_one({"id": user_id})
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail=DB_CONNECTION_ERROR) from exc

    if not user:
        raise HTTPException(status_code=401, detail="Authenticated user not found")

    return user
