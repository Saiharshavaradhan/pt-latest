"""
Test Run model for test execution records
"""
from pydantic import Field
from typing import Optional, Dict, Any, List
from enum import Enum
from datetime import datetime
from .base import BaseDBModel, PyObjectId
from .test_configuration import ToolType

class RunStatus(str, Enum):
    """Test run status"""
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class TestRun(BaseDBModel):
    """Test execution record"""
    run_id: str = Field(..., description="Unique run identifier")
    
    # Identification & Metadata
    project_id: Optional[PyObjectId] = Field(None, description="Project ID")
    environment_id: Optional[PyObjectId] = Field(None, description="Environment ID")
    config_id: Optional[PyObjectId] = Field(None, description="Configuration template ID")
    baseline_id: Optional[PyObjectId] = Field(None, description="Baseline for comparison")
    
    test_name: str = Field(..., description="Test run name")
    module_name: Optional[str] = Field(None, description="Module/feature being tested")
    build_version: Optional[str] = Field(None, description="Build/version/commit ID")
    
    # Tool & Execution
    tool: ToolType = Field(..., description="Tool used")
    scenario_type: Optional[str] = Field(None, description="Test scenario type")
    execution_mode: Optional[str] = Field(None, description="Execution mode")
    
    # User & Purpose
    tester: Optional[str] = Field(None, description="User who triggered the run")
    triggered_by: Optional[str] = Field(None, description="Trigger source (manual, CI/CD, scheduled)")
    notes: Optional[str] = Field(None, description="Test run notes/description")
    
    # Configuration Snapshot
    config_snapshot: Dict[str, Any] = Field(default_factory=dict, description="Configuration used for this run")
    
    # Status & Timing
    status: RunStatus = Field(default=RunStatus.PENDING, description="Run status")
    started_at: Optional[datetime] = Field(None, description="Start timestamp")
    completed_at: Optional[datetime] = Field(None, description="Completion timestamp")
    duration_seconds: Optional[int] = Field(None, description="Actual duration in seconds")
    estimated_duration_seconds: Optional[int] = Field(None, description="Estimated duration")
    
    # Results & Reports
    reports: List[Dict[str, Any]] = Field(default_factory=list, description="Generated reports")
    test_options: List[str] = Field(default_factory=list, description="Test options/tools used")
    
    # Logs & Insights
    logs: Dict[str, Any] = Field(default_factory=dict, description="Execution logs")
    ai_insights: Dict[str, Any] = Field(default_factory=dict, description="AI-generated insights")
    overall_summary: Optional[str] = Field(None, description="Overall test summary")
    
    # Performance Metrics Summary
    metrics_summary: Dict[str, Any] = Field(default_factory=dict, description="Summary metrics")
    
    # Response & Exit Info
    response: Dict[str, Any] = Field(default_factory=dict, description="Tool response data")
    exit_code: Optional[int] = Field(None, description="Process exit code")
    error_message: Optional[str] = Field(None, description="Error message if failed")
    
    # Tags & Labels
    tags: List[str] = Field(default_factory=list, description="Run tags")
    labels: Dict[str, str] = Field(default_factory=dict, description="Custom labels")
    
    class Config:
        json_schema_extra = {
            "example": {
                "run_id": "payments_load_test_2025_10_14",
                "test_name": "Payments API Load Test",
                "module_name": "/v1/transactions",
                "build_version": "v3.2.4",
                "tool": "locust",
                "scenario_type": "load",
                "tester": "Arun",
                "status": "completed",
                "notes": "Regression run after DB upgrade"
            }
        }

class TestRunCreate(BaseDBModel):
    """Schema for creating a test run"""
    run_id: Optional[str] = None  # Auto-generate if not provided
    project_id: Optional[str] = None
    environment_id: Optional[str] = None
    config_id: Optional[str] = None
    baseline_id: Optional[str] = None
    test_name: str
    module_name: Optional[str] = None
    build_version: Optional[str] = None
    tool: ToolType
    scenario_type: Optional[str] = None
    execution_mode: Optional[str] = None
    tester: Optional[str] = None
    triggered_by: Optional[str] = None
    notes: Optional[str] = None
    config_snapshot: Dict[str, Any] = Field(default_factory=dict)
    estimated_duration_seconds: Optional[int] = None
    test_options: List[str] = Field(default_factory=list)
    tags: List[str] = Field(default_factory=list)
    labels: Dict[str, str] = Field(default_factory=dict)

class TestRunUpdate(BaseDBModel):
    """Schema for updating a test run"""
    status: Optional[RunStatus] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    reports: Optional[List[Dict[str, Any]]] = None
    logs: Optional[Dict[str, Any]] = None
    ai_insights: Optional[Dict[str, Any]] = None
    overall_summary: Optional[str] = None
    metrics_summary: Optional[Dict[str, Any]] = None
    response: Optional[Dict[str, Any]] = None
    exit_code: Optional[int] = None
    error_message: Optional[str] = None
    tags: Optional[List[str]] = None
    labels: Optional[Dict[str, str]] = None

