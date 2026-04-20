from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
from pathlib import Path
from dotenv import load_dotenv

ENV_FILE = Path(__file__).resolve().with_name(".env")
# Ensure the backend always loads its own .env file, even when uvicorn is started elsewhere.
load_dotenv(dotenv_path=ENV_FILE, override=True)

# Initialize FastAPI app
app = FastAPI()

# CORS middleware - Production ready
allowed_origins = [origin.strip() for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:3001").split(",") if origin.strip()]
if not allowed_origins:
    allowed_origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
@app.on_event("startup")
async def startup_db_client():
    mongodb_url = os.getenv("MONGODB_URL")
    if not mongodb_url:
        raise RuntimeError("MONGODB_URL environment variable not set!")

    # Optional: allow invalid certs for development only
    allow_invalid = os.getenv("TLS_ALLOW_INVALID_CERTS", "false").lower() == "true"

    # If using Atlas non-SRV URL without explicit TLS param, append it for safety
    needs_tls_param = (
        mongodb_url.startswith("mongodb://")
        and "mongodb.net" in mongodb_url
        and ("tls=" not in mongodb_url and "ssl=" not in mongodb_url)
    )
    if needs_tls_param:
        separator = "&" if "?" in mongodb_url else "?"
        mongodb_url = f"{mongodb_url}{separator}tls=true"

    # Create client with a finite selection timeout and optional cert relax for dev
    app.mongodb_client = AsyncIOMotorClient(
        mongodb_url,
        serverSelectionTimeoutMS=20000,
        tlsAllowInvalidCertificates=allow_invalid,
    )
    app.mongodb = app.mongodb_client.team_optimizer

@app.on_event("shutdown")
async def shutdown_db_client():
    app.mongodb_client.close()

# Include routers
try:
    from auth.routes import router as auth_router
    app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
except ImportError:
    pass

try:
    from employees.routes import router as employees_router
    app.include_router(employees_router, prefix="/employees", tags=["Employees"])
except ImportError:
    pass

try:
    from projects.routes import router as projects_router
    app.include_router(projects_router, prefix="/projects", tags=["Projects"])
except ImportError:
    pass

try:
    from optimization.routes_simple import router as optimization_router
    app.include_router(optimization_router, prefix="/optimize", tags=["Optimization"])
except ImportError:
    pass

try:
    from analytics.routes import router as analytics_router
    app.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
except ImportError:
    pass

try:
    from collaboration.routes import router as collaboration_router
    app.include_router(collaboration_router, prefix="/collaboration", tags=["Collaboration"])
except ImportError:
    pass

@app.get("/")
async def root():
    return {"message": "TeamOptimizer API is running"}

@app.get("/test")
async def test():
    return {"message": "Test endpoint working", "status": "ok"} 

# Simple DB ping for connectivity diagnostics
@app.get("/_db_ping")
async def db_ping():
    try:
        result = await app.mongodb_client.admin.command("ping")
        return {"ok": True, "result": result}
    except Exception as exc:
        return {"ok": False, "error": str(exc)}
