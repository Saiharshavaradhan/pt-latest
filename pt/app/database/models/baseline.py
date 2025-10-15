"""
Baseline model for performance baseline snapshots
"""
from pydantic import Field
from typing import Optional, Dict, Any
from datetime import datetime
from .base import BaseDBModel, PyObjectId

class Baseline(BaseDBModel):
    """Performance baseline for comparison"""
    baseline_name: str = Field(..., description="Baseline name/identifier")
    project_id: Optional[PyObjectId] = Field(None, description="Associated project")
    test_run_id: PyObjectId = Field(..., description="Original test run ID")
    
    # Version Info
    version: str = Field(..., description="Version/build/commit ID")
    environment: str = Field(..., description="Environment (staging/prod)")
    
    # Baseline Metrics
    metrics: Dict[str, Any] = Field(..., description="Baseline performance metrics")
    
    # SLA Thresholds
    sla_thresholds: Dict[str, Any] = Field(default_factory=dict, description="SLA thresholds")
    
    # Approval Info
    approved_by: Optional[str] = Field(None, description="Who approved this baseline")
    approved_at: Optional[datetime] = Field(None, description="Approval timestamp")
    is_active: bool = Field(default=True, description="Active baseline status")
    
    # Metadata
    description: Optional[str] = Field(None, description="Baseline description")
    tags: list[str] = Field(default_factory=list, description="Baseline tags")
    
    class Config:
        json_schema_extra = {
            "example": {
                "baseline_name": "v3.2.4_production_baseline",
                "version": "v3.2.4",
                "environment": "production",
                "metrics": {
                    "avg_response_time": 200,
                    "p95_response_time": 450,
                    "error_rate": 0.5,
                    "throughput": 1000
                },
                "sla_thresholds": {
                    "max_response_time": 500,
                    "max_error_rate": 1.0
                }
            }
        }

class BaselineCreate(BaseDBModel):
    """Schema for creating baseline"""
    baseline_name: str
    project_id: Optional[str] = None
    test_run_id: str
    version: str
    environment: str
    metrics: Dict[str, Any]
    sla_thresholds: Dict[str, Any] = Field(default_factory=dict)
    approved_by: Optional[str] = None
    description: Optional[str] = None
    tags: list[str] = Field(default_factory=list)

class BaselineUpdate(BaseDBModel):
    """Schema for updating baseline"""
    baseline_name: Optional[str] = None
    metrics: Optional[Dict[str, Any]] = None
    sla_thresholds: Optional[Dict[str, Any]] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    is_active: Optional[bool] = None
    description: Optional[str] = None
    tags: Optional[list[str]] = None

