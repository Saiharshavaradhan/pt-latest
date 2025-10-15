"""
Report model for storing report metadata
"""
from pydantic import Field
from typing import Optional
from enum import Enum
from .base import BaseDBModel, PyObjectId

class ReportFormat(str, Enum):
    """Report format types"""
    HTML = "html"
    PDF = "pdf"
    CSV = "csv"
    JSON = "json"
    EXCEL = "excel"

class Report(BaseDBModel):
    """Generated report metadata"""
    test_run_id: PyObjectId = Field(..., description="Associated test run ID")
    report_name: str = Field(..., description="Report name")
    report_format: ReportFormat = Field(..., description="Report format")
    
    # Storage
    file_path: Optional[str] = Field(None, description="Local file path")
    s3_url: Optional[str] = Field(None, description="S3/cloud storage URL")
    public_url: Optional[str] = Field(None, description="Public accessible URL")
    
    # Metadata
    file_size_bytes: Optional[int] = Field(None, description="File size in bytes")
    generated_by: Optional[str] = Field(None, description="User who generated report")
    
    # Report Content Summary
    summary: Optional[str] = Field(None, description="Report summary")
    
    class Config:
        json_schema_extra = {
            "example": {
                "test_run_id": "507f1f77bcf86cd799439011",
                "report_name": "Load_Test_Report_2025_10_14",
                "report_format": "html",
                "file_path": "/reports/load_test_2025_10_14.html",
                "file_size_bytes": 524288
            }
        }

class ReportCreate(BaseDBModel):
    """Schema for creating report"""
    test_run_id: str
    report_name: str
    report_format: ReportFormat
    file_path: Optional[str] = None
    s3_url: Optional[str] = None
    public_url: Optional[str] = None
    file_size_bytes: Optional[int] = None
    generated_by: Optional[str] = None
    summary: Optional[str] = None

