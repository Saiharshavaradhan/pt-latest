from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime

from app.database.connection import get_database
from app.database.repositories.test_run_repository import TestRunRepository
from app.database.models.test_run import TestRunCreate, TestRunUpdate, RunStatus
from motor.motor_asyncio import AsyncIOMotorDatabase

router = APIRouter(prefix="/runs", tags=["runs"])

# Helper function to create repository (can be called directly)
def create_test_run_repo() -> TestRunRepository:
    """Create a TestRunRepository instance directly"""
    db = get_database()
    return TestRunRepository(db)

# Dependency to get repository (for FastAPI dependency injection)
def get_test_run_repo(db: AsyncIOMotorDatabase = Depends(get_database)) -> TestRunRepository:
    return TestRunRepository(db)

# -------------------
# Pydantic Models (for backward compatibility)
# -------------------
class Run(BaseModel):
    run_id: Optional[str] = None
    timestamp: str
    reports: Optional[List[Dict[str, Any]]] = None
    test_options: Optional[List[str]] = None
    logs: Optional[Dict[str, Any]] = None
    ai_insights: Optional[Dict[str, Any]] = None
    overall_summary: Optional[str] = None
    status: Optional[str] = None
    completedAt: Optional[str] = None
    response: Optional[Dict[str, Any]] = None
    estimatedDurationSeconds: Optional[int] = None

# -------------------
# CRUD Routes
# -------------------
@router.post("/")
async def add_run(run: Run, repo: TestRunRepository = Depends(get_test_run_repo)):
    """Create a new test run"""
    try:
        run_id = run.run_id or str(uuid.uuid4())
        
        # Parse timestamp
        try:
            created_at = datetime.fromisoformat(run.timestamp.replace('Z', '+00:00'))
        except:
            created_at = datetime.utcnow()
        
        # Determine tool from test_options
        tool = "unknown"
        if run.test_options:
            for opt in run.test_options:
                opt_lower = str(opt).lower()
                if 'jmeter' in opt_lower:
                    tool = "jmeter"
                    break
                elif 'locust' in opt_lower:
                    tool = "locust"
                    break
                elif 'k6' in opt_lower:
                    tool = "k6"
                    break
                elif 'lighthouse' in opt_lower:
                    tool = "lighthouse"
                    break
        
        # Create run document
        run_doc = {
            "run_id": run_id,
            "test_name": run_id,
            "tool": tool,
            "status": run.status or "pending",
            "reports": run.reports or [],
            "test_options": run.test_options or [],
            "logs": run.logs or {},
            "ai_insights": run.ai_insights or {},
            "overall_summary": run.overall_summary,
            "response": run.response or {},
            "estimated_duration_seconds": run.estimatedDurationSeconds,
            "created_at": created_at
        }
        
        if run.completedAt:
            try:
                run_doc["completed_at"] = datetime.fromisoformat(run.completedAt.replace('Z', '+00:00'))
            except:
                pass
        
        inserted_id = await repo.create(run_doc)
        return {"status": "success", "run_id": run_id, "id": inserted_id}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating run: {str(e)}")

@router.get("/")
async def get_all_runs(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[str] = None,
    tool: Optional[str] = None,
    repo: TestRunRepository = Depends(get_test_run_repo)
):
    """Get all test runs with filtering and pagination"""
    try:
        query = {}
        if status:
            query["status"] = status
        if tool:
            query["tool"] = tool
        
        runs = await repo.find_all(query, skip=skip, limit=limit)
        
        # Return array directly for frontend compatibility
        return runs
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching runs: {str(e)}")

@router.get("/statistics")
async def get_run_statistics(
    project_id: Optional[str] = None,
    repo: TestRunRepository = Depends(get_test_run_repo)
):
    """Get test run statistics"""
    try:
        stats = await repo.get_run_statistics(project_id)
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching statistics: {str(e)}")

@router.get("/{run_id}")
async def get_run(run_id: str, repo: TestRunRepository = Depends(get_test_run_repo)):
    """Get a specific test run by run_id"""
    try:
        run = await repo.find_by_run_id(run_id)
        if not run:
            raise HTTPException(status_code=404, detail="Run not found")
        return run
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching run: {str(e)}")

@router.put("/{run_id}")
async def edit_run(
    run_id: str, 
    payload: Dict[str, Any],
    repo: TestRunRepository = Depends(get_test_run_repo)
):
    """Full replace: merges client payload into existing run"""
    try:
        run = await repo.find_by_run_id(run_id)
        if not run:
            raise HTTPException(status_code=404, detail="Run not found")
        
        # Preserve run_id
        payload["run_id"] = run_id
        
        # Update the run
        success = await repo.update(run['_id'], payload)
        
        if success:
            return {"status": "success", "run_id": run_id}
        else:
            raise HTTPException(status_code=500, detail="Update failed")
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating run: {str(e)}")

@router.patch("/{run_id}")
async def patch_run(
    run_id: str, 
    payload: Dict[str, Any],
    repo: TestRunRepository = Depends(get_test_run_repo)
):
    """Partial update: only updates fields sent by client"""
    try:
        run = await repo.find_by_run_id(run_id)
        if not run:
            raise HTTPException(status_code=404, detail="Run not found")
        
        success = await repo.update(run['_id'], payload)
        
        if success:
            return {"status": "success", "run_id": run_id}
        else:
            raise HTTPException(status_code=500, detail="Update failed")
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error patching run: {str(e)}")

@router.delete("/{run_id}")
async def delete_run(run_id: str, repo: TestRunRepository = Depends(get_test_run_repo)):
    """Delete a test run"""
    try:
        run = await repo.find_by_run_id(run_id)
        if not run:
            return {"status": "error", "message": "Run not found", "status_code": 404}
        
        success = await repo.delete(run['_id'])
        
        if success:
            return {"status": "success", "message": f"Run {run_id} deleted"}
        else:
            return {"status": "error", "message": "Delete failed", "status_code": 500}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting run: {str(e)}")

@router.delete("/clear-logs")
async def clear_logs(repo: TestRunRepository = Depends(get_test_run_repo)):
    """Clears logs and AI insights for all runs"""
    try:
        count = await repo.update_many(
            {},
            {"logs": {}, "ai_insights": {}}
        )
        return {"status": "success", "message": f"Cleared logs for {count} runs"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error clearing logs: {str(e)}")



