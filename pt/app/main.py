from fastapi import FastAPI
from fastapi.responses import JSONResponse
from .controllers import perf_controller
from app.config import GEMINI_API_KEY
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from app.controllers import db_controller
from app.database.connection import connect_to_mongo, close_mongo_connection, check_db_health, get_database
from app.database.init_db import initialize_database
from contextlib import asynccontextmanager
import logging

logger = logging.getLogger(__name__)

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     """Manage application lifespan events"""
#     # Startup
#     logger.info("🚀 Starting P.A.I.R. application...")
#     try:
#         # Connect to MongoDB
#         await connect_to_mongo()
        
#         # Initialize database (create collections and indexes)
#         db = get_database()
#         await initialize_database(db, seed_data=False)
        
#         logger.info("✓ Application startup completed successfully")
#     except Exception as e:
#         logger.error(f"✗ Error during startup: {e}")
#         raise
    
#     yield
    
#     # Shutdown
#     logger.info("Shutting down P.A.I.R. application...")
#     await close_mongo_connection()
#     logger.info("✓ Application shutdown completed")

app = FastAPI(
    title="P.A.I.R. – Performance + AI + Reliability",
    # lifespan=lifespan
)
# Serve static files
app.mount("/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static")
# origins = [
#     "http://127.0.0.1:8000",
#     "http://localhost:8000",
#     "http://localhost:5173",
# ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Root endpoint
@app.get("/")
async def root():
    return JSONResponse({
        "message": "P.A.I.R. – Performance + AI + Reliability API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "docs": "/docs",
            "api": "/api",
            "health": "/health"
        }
    })

# Health check endpoint
@app.get("/health")
async def health_check():
    db_health = await check_db_health()
    
    overall_status = "healthy" if db_health.get("status") == "healthy" else "degraded"
    
    return JSONResponse({
        "status": overall_status,
        "service": "P.A.I.R. Performance Testing API",
        "database": db_health
    })

# Favicon endpoint
@app.get("/favicon.ico")
async def favicon():
    return JSONResponse({"message": "No favicon configured"})

app.include_router(perf_controller.router, prefix="/api", tags=["performance"])
app.include_router(db_controller.router, prefix="/api", tags=["runs"])

# Import and include the new API controller
from app.controllers import api_controller
app.include_router(api_controller.router, tags=["collections"])
