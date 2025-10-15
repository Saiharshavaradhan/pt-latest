"""
Comprehensive API Controller for all MongoDB collections
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.database.connection import get_database
from app.database.repositories.project_repository import ProjectRepository
from app.database.repositories.environment_repository import EnvironmentRepository
from app.database.repositories.test_configuration_repository import TestConfigurationRepository
from app.database.repositories.test_result_repository import TestResultRepository
from app.database.repositories.baseline_repository import BaselineRepository
from app.database.repositories.report_repository import ReportRepository
from app.database.repositories.test_script_repository import TestScriptRepository

from app.database.models.project import ProjectCreate, ProjectUpdate
from app.database.models.environment import EnvironmentCreate, EnvironmentUpdate
from app.database.models.test_configuration import TestConfigurationCreate, TestConfigurationUpdate
from app.database.models.test_result import TestResultCreate, TestResultBatch
from app.database.models.baseline import BaselineCreate, BaselineUpdate
from app.database.models.report import ReportCreate
from app.database.models.test_script import TestScriptCreate, TestScriptUpdate

router = APIRouter(prefix="/api/v1", tags=["api"])

# ==================== PROJECTS ====================
@router.post("/projects", response_model=Dict[str, Any])
async def create_project(
    project: ProjectCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a new project"""
    try:
        repo = ProjectRepository(db)
        
        # Check if project name already exists
        existing = await repo.find_by_name(project.project_name)
        if existing:
            raise HTTPException(status_code=400, detail="Project name already exists")
        
        project_id = await repo.create(project.dict(exclude_unset=True))
        return {"status": "success", "id": project_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating project: {str(e)}")

@router.get("/projects", response_model=List[Dict[str, Any]])
async def get_projects(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    is_active: Optional[bool] = None,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all projects"""
    try:
        repo = ProjectRepository(db)
        query = {}
        if is_active is not None:
            query["is_active"] = is_active
        
        projects = await repo.find_all(query, skip=skip, limit=limit)
        return projects
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching projects: {str(e)}")

@router.get("/projects/{project_id}", response_model=Dict[str, Any])
async def get_project(
    project_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get project by ID"""
    try:
        repo = ProjectRepository(db)
        project = await repo.find_by_id(project_id)
        if not project:
            raise HTTPException(status_code=404, detail="Project not found")
        return project
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching project: {str(e)}")

@router.put("/projects/{project_id}")
async def update_project(
    project_id: str,
    project: ProjectUpdate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Update project"""
    try:
        repo = ProjectRepository(db)
        success = await repo.update(project_id, project.dict(exclude_unset=True))
        if not success:
            raise HTTPException(status_code=404, detail="Project not found")
        return {"status": "success", "id": project_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating project: {str(e)}")

@router.delete("/projects/{project_id}")
async def delete_project(
    project_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Delete project"""
    try:
        repo = ProjectRepository(db)
        success = await repo.delete(project_id)
        if not success:
            raise HTTPException(status_code=404, detail="Project not found")
        return {"status": "success", "message": "Project deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting project: {str(e)}")

# ==================== ENVIRONMENTS ====================
@router.post("/environments")
async def create_environment(
    environment: EnvironmentCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a new environment"""
    try:
        repo = EnvironmentRepository(db)
        
        # Check if environment name already exists
        existing = await repo.find_by_name(environment.name)
        if existing:
            raise HTTPException(status_code=400, detail="Environment name already exists")
        
        env_id = await repo.create(environment.dict(exclude_unset=True))
        return {"status": "success", "id": env_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating environment: {str(e)}")

@router.get("/environments")
async def get_environments(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    is_active: Optional[bool] = None,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all environments"""
    try:
        repo = EnvironmentRepository(db)
        query = {}
        if is_active is not None:
            query["is_active"] = is_active
        
        environments = await repo.find_all(query, skip=skip, limit=limit)
        return environments
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching environments: {str(e)}")

@router.get("/environments/{env_id}")
async def get_environment(
    env_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get environment by ID"""
    try:
        repo = EnvironmentRepository(db)
        environment = await repo.find_by_id(env_id)
        if not environment:
            raise HTTPException(status_code=404, detail="Environment not found")
        return environment
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching environment: {str(e)}")

@router.put("/environments/{env_id}")
async def update_environment(
    env_id: str,
    environment: EnvironmentUpdate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Update environment"""
    try:
        repo = EnvironmentRepository(db)
        success = await repo.update(env_id, environment.dict(exclude_unset=True))
        if not success:
            raise HTTPException(status_code=404, detail="Environment not found")
        return {"status": "success", "id": env_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating environment: {str(e)}")

@router.delete("/environments/{env_id}")
async def delete_environment(
    env_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Delete environment"""
    try:
        repo = EnvironmentRepository(db)
        success = await repo.delete(env_id)
        if not success:
            raise HTTPException(status_code=404, detail="Environment not found")
        return {"status": "success", "message": "Environment deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting environment: {str(e)}")

# ==================== TEST CONFIGURATIONS ====================
@router.post("/configurations")
async def create_configuration(
    config: TestConfigurationCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a new test configuration"""
    try:
        repo = TestConfigurationRepository(db)
        config_id = await repo.create(config.dict(exclude_unset=True))
        return {"status": "success", "id": config_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating configuration: {str(e)}")

@router.get("/configurations")
async def get_configurations(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    project_id: Optional[str] = None,
    tool: Optional[str] = None,
    is_active: Optional[bool] = None,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all test configurations"""
    try:
        repo = TestConfigurationRepository(db)
        
        if project_id:
            configurations = await repo.find_by_project(project_id)
        elif tool:
            configurations = await repo.find_by_tool(tool)
        else:
            query = {}
            if is_active is not None:
                query["is_active"] = is_active
            configurations = await repo.find_all(query, skip=skip, limit=limit)
        
        return configurations
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching configurations: {str(e)}")

@router.get("/configurations/{config_id}")
async def get_configuration(
    config_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get configuration by ID"""
    try:
        repo = TestConfigurationRepository(db)
        configuration = await repo.find_by_id(config_id)
        if not configuration:
            raise HTTPException(status_code=404, detail="Configuration not found")
        return configuration
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching configuration: {str(e)}")

@router.put("/configurations/{config_id}")
async def update_configuration(
    config_id: str,
    config: TestConfigurationUpdate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Update configuration"""
    try:
        repo = TestConfigurationRepository(db)
        success = await repo.update(config_id, config.dict(exclude_unset=True))
        if not success:
            raise HTTPException(status_code=404, detail="Configuration not found")
        return {"status": "success", "id": config_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating configuration: {str(e)}")

@router.delete("/configurations/{config_id}")
async def delete_configuration(
    config_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Delete configuration"""
    try:
        repo = TestConfigurationRepository(db)
        success = await repo.delete(config_id)
        if not success:
            raise HTTPException(status_code=404, detail="Configuration not found")
        return {"status": "success", "message": "Configuration deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting configuration: {str(e)}")

# ==================== TEST RESULTS ====================
@router.post("/results")
async def create_result(
    result: TestResultCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a test result"""
    try:
        repo = TestResultRepository(db)
        result_id = await repo.create(result.dict(exclude_unset=True))
        return {"status": "success", "id": result_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating result: {str(e)}")

@router.post("/results/batch")
async def create_results_batch(
    batch: TestResultBatch,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Batch create test results"""
    try:
        repo = TestResultRepository(db)
        result_data = [r.dict(exclude_unset=True) for r in batch.results]
        result_ids = await repo.create_batch(result_data)
        return {"status": "success", "count": len(result_ids), "ids": result_ids}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating batch results: {str(e)}")

@router.get("/results/run/{test_run_id}")
async def get_results_by_run(
    test_run_id: str,
    limit: int = Query(1000, ge=1, le=10000),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get results for a test run"""
    try:
        repo = TestResultRepository(db)
        results = await repo.find_by_test_run(test_run_id, limit=limit)
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching results: {str(e)}")

@router.get("/results/run/{test_run_id}/summary")
async def get_results_summary(
    test_run_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get metrics summary for a test run"""
    try:
        repo = TestResultRepository(db)
        summary = await repo.get_metrics_summary(test_run_id)
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching summary: {str(e)}")

# ==================== BASELINES ====================
@router.post("/baselines")
async def create_baseline(
    baseline: BaselineCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a performance baseline"""
    try:
        repo = BaselineRepository(db)
        baseline_id = await repo.create(baseline.dict(exclude_unset=True))
        return {"status": "success", "id": baseline_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating baseline: {str(e)}")

@router.get("/baselines")
async def get_baselines(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    project_id: Optional[str] = None,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all baselines"""
    try:
        repo = BaselineRepository(db)
        
        if project_id:
            baselines = await repo.find_by_project(project_id)
        else:
            baselines = await repo.find_all({}, skip=skip, limit=limit)
        
        return baselines
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching baselines: {str(e)}")

@router.get("/baselines/{baseline_id}")
async def get_baseline(
    baseline_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get baseline by ID"""
    try:
        repo = BaselineRepository(db)
        baseline = await repo.find_by_id(baseline_id)
        if not baseline:
            raise HTTPException(status_code=404, detail="Baseline not found")
        return baseline
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching baseline: {str(e)}")

@router.put("/baselines/{baseline_id}")
async def update_baseline(
    baseline_id: str,
    baseline: BaselineUpdate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Update baseline"""
    try:
        repo = BaselineRepository(db)
        success = await repo.update(baseline_id, baseline.dict(exclude_unset=True))
        if not success:
            raise HTTPException(status_code=404, detail="Baseline not found")
        return {"status": "success", "id": baseline_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating baseline: {str(e)}")

# ==================== REPORTS ====================
@router.post("/reports")
async def create_report(
    report: ReportCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a report"""
    try:
        repo = ReportRepository(db)
        report_id = await repo.create(report.dict(exclude_unset=True))
        return {"status": "success", "id": report_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating report: {str(e)}")

@router.get("/reports/run/{test_run_id}")
async def get_reports_by_run(
    test_run_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get reports for a test run"""
    try:
        repo = ReportRepository(db)
        reports = await repo.find_by_test_run(test_run_id)
        return reports
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching reports: {str(e)}")

# ==================== TEST SCRIPTS ====================
@router.post("/scripts")
async def create_script(
    script: TestScriptCreate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Create a test script"""
    try:
        repo = TestScriptRepository(db)
        script_id = await repo.create(script.dict(exclude_unset=True))
        return {"status": "success", "id": script_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating script: {str(e)}")

@router.get("/scripts")
async def get_scripts(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    tool: Optional[str] = None,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get all test scripts"""
    try:
        repo = TestScriptRepository(db)
        
        if tool:
            scripts = await repo.find_by_tool(tool)
        else:
            scripts = await repo.find_all({}, skip=skip, limit=limit)
        
        return scripts
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching scripts: {str(e)}")

@router.get("/scripts/{script_id}")
async def get_script(
    script_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Get script by ID"""
    try:
        repo = TestScriptRepository(db)
        script = await repo.find_by_id(script_id)
        if not script:
            raise HTTPException(status_code=404, detail="Script not found")
        return script
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching script: {str(e)}")

@router.put("/scripts/{script_id}")
async def update_script(
    script_id: str,
    script: TestScriptUpdate,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Update script"""
    try:
        repo = TestScriptRepository(db)
        success = await repo.update(script_id, script.dict(exclude_unset=True))
        if not success:
            raise HTTPException(status_code=404, detail="Script not found")
        return {"status": "success", "id": script_id}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating script: {str(e)}")

@router.delete("/scripts/{script_id}")
async def delete_script(
    script_id: str,
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Delete script"""
    try:
        repo = TestScriptRepository(db)
        success = await repo.delete(script_id)
        if not success:
            raise HTTPException(status_code=404, detail="Script not found")
        return {"status": "success", "message": "Script deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error deleting script: {str(e)}")

