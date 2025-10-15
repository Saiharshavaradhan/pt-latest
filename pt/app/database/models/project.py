"""
Project model for organizing test runs by application/project
"""
from pydantic import Field
from typing import Optional
from .base import BaseDBModel

class Project(BaseDBModel):
    """Project/Application model"""
    project_name: str = Field(..., description="Name of the project/application")
    description: Optional[str] = Field(None, description="Project description")
    owner: Optional[str] = Field(None, description="Project owner/team")
    is_active: bool = Field(default=True, description="Project active status")
    tags: list[str] = Field(default_factory=list, description="Project tags")
    
    class Config:
        json_schema_extra = {
            "example": {
                "project_name": "Payments API",
                "description": "Payment processing service",
                "owner": "Backend Team",
                "is_active": True,
                "tags": ["api", "payments", "critical"]
            }
        }

class ProjectCreate(BaseDBModel):
    """Schema for creating a new project"""
    project_name: str
    description: Optional[str] = None
    owner: Optional[str] = None
    tags: list[str] = Field(default_factory=list)

class ProjectUpdate(BaseDBModel):
    """Schema for updating a project"""
    project_name: Optional[str] = None
    description: Optional[str] = None
    owner: Optional[str] = None
    is_active: Optional[bool] = None
    tags: Optional[list[str]] = None

