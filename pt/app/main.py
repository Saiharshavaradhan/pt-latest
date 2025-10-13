from fastapi import FastAPI
from fastapi.responses import JSONResponse
from .controllers import perf_controller
from app.config import GEMINI_API_KEY
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from app.controllers import db_controller

app = FastAPI(title="P.A.I.R. – Performance + AI + Reliability")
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
    return JSONResponse({
        "status": "healthy",
        "service": "P.A.I.R. Performance Testing API",
        "timestamp": "2024-01-01T00:00:00Z"
    })

# Favicon endpoint
@app.get("/favicon.ico")
async def favicon():
    return JSONResponse({"message": "No favicon configured"})

app.include_router(perf_controller.router, prefix="/api", tags=["performance"])
app.include_router(db_controller.router, prefix="/api", tags=["runs"])
