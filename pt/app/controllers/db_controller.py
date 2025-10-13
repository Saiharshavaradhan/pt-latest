from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
import json
import os

DB_FILE = "runs.json"
router = APIRouter(prefix="/runs", tags=["runs"])

# -------------------
# Pydantic Models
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
# Utility Functions
# -------------------
def load_db():
    if not os.path.exists(DB_FILE) or os.path.getsize(DB_FILE) == 0:
        return {"runs": []}
    with open(DB_FILE, "r") as f:
        return json.load(f)

def save_db(data):
    temp_file = DB_FILE + ".tmp"
    with open(temp_file, "w") as f:
        json.dump(data, f, indent=2)
    os.replace(temp_file, DB_FILE)

# -------------------
# Routes
# -------------------
@router.post("/")
def add_run(run: Run):
    db = load_db()
    run.run_id = run.run_id or str(uuid.uuid4())
    db["runs"].append(run.dict())
    save_db(db)
    return {"status": "success", "run_id": run.run_id}

@router.get("/")
def get_all_runs():
    return load_db()

@router.get("/{run_id}")
def get_run(run_id: str):
    db = load_db()
    for run in db["runs"]:
        if run["run_id"] == run_id:
            return run
    raise HTTPException(status_code=404, detail="Run not found")

@router.put("/{run_id}")
def edit_run(run_id: str, payload: Dict[str, Any]):
    """
    Full replace: merges client payload into existing run
    Maintains dynamic keys like reports, logs, ai_insights
    """
    db = load_db()
    for idx, run in enumerate(db["runs"]):
        if run["run_id"] == run_id:
            updated_run = {**run, **payload}
            updated_run["run_id"] = run_id
            db["runs"][idx] = updated_run
            save_db(db)
            return {"status": "success", "run_id": run_id}
    raise HTTPException(status_code=404, detail="Run not found")

@router.patch("/{run_id}")
def patch_run(run_id: str, payload: Dict[str, Any]):
    """
    Partial update: only updates fields sent by client
    """
    db = load_db()
    for idx, run in enumerate(db["runs"]):
        if run["run_id"] == run_id:
            run.update(payload)
            db["runs"][idx] = run
            save_db(db)
            return {"status": "success", "run_id": run_id}
    raise HTTPException(status_code=404, detail="Run not found")

@router.delete("/clear-logs")
def clear_logs():
    """
    Clears logs and AI insights for all runs
    """
    db = load_db()
    for run in db["runs"]:
        run["logs"] = {}
        run["ai_insights"] = {}
    save_db(db)
    return {"status": "success", "message": "All logs cleared"}
