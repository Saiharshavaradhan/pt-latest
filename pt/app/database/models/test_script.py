"""
Test Script model for storing test scripts and files
"""
from pydantic import Field
from typing import Optional, List
from .base import BaseDBModel, PyObjectId
from .test_configuration import ToolType

class TestScript(BaseDBModel):
    """Test script/file storage"""
    script_name: str = Field(..., description="Script name")
    tool: ToolType = Field(..., description="Tool this script is for")
    
    # Script Content
    script_content: str = Field(..., description="Script content/code")
    file_path: Optional[str] = Field(None, description="Original file path")
    
    # Version Control
    version: str = Field(default="1.0.0", description="Script version")
    parent_version_id: Optional[PyObjectId] = Field(None, description="Parent version for history")
    
    # Dependencies
    dependencies: List[str] = Field(default_factory=list, description="Script dependencies")
    data_files: List[str] = Field(default_factory=list, description="Associated data files (CSV, etc.)")
    
    # Metadata
    description: Optional[str] = Field(None, description="Script description")
    author: Optional[str] = Field(None, description="Script author")
    tags: List[str] = Field(default_factory=list, description="Script tags")
    is_active: bool = Field(default=True, description="Active status")
    
    class Config:
        json_schema_extra = {
            "example": {
                "script_name": "api_load_test.py",
                "tool": "locust",
                "script_content": "from locust import HttpUser, task...",
                "version": "1.0.0",
                "dependencies": ["locust>=2.0"],
                "description": "API load test script"
            }
        }

class TestScriptCreate(BaseDBModel):
    """Schema for creating test script"""
    script_name: str
    tool: ToolType
    script_content: str
    file_path: Optional[str] = None
    version: str = "1.0.0"
    parent_version_id: Optional[str] = None
    dependencies: List[str] = Field(default_factory=list)
    data_files: List[str] = Field(default_factory=list)
    description: Optional[str] = None
    author: Optional[str] = None
    tags: List[str] = Field(default_factory=list)

class TestScriptUpdate(BaseDBModel):
    """Schema for updating test script"""
    script_name: Optional[str] = None
    script_content: Optional[str] = None
    file_path: Optional[str] = None
    version: Optional[str] = None
    dependencies: Optional[List[str]] = None
    data_files: Optional[List[str]] = None
    description: Optional[str] = None
    author: Optional[str] = None
    tags: Optional[List[str]] = None
    is_active: Optional[bool] = None

