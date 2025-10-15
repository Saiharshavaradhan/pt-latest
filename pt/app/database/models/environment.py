"""
Environment model for test environment configurations
"""
from pydantic import Field, HttpUrl
from typing import Optional, Dict, Any
from .base import BaseDBModel

class Environment(BaseDBModel):
    """Environment configuration model"""
    name: str = Field(..., description="Environment name (staging, prod, qa)")
    base_url: str = Field(..., description="Base URL for the environment")
    description: Optional[str] = Field(None, description="Environment description")
    variables: Dict[str, Any] = Field(default_factory=dict, description="Environment variables")
    headers: Dict[str, str] = Field(default_factory=dict, description="Default headers")
    is_active: bool = Field(default=True, description="Environment active status")
    
    class Config:
        json_schema_extra = {
            "example": {
                "name": "staging",
                "base_url": "https://api-staging.example.com",
                "description": "Staging environment",
                "variables": {"API_VERSION": "v1"},
                "headers": {"X-Environment": "staging"},
                "is_active": True
            }
        }

class EnvironmentCreate(BaseDBModel):
    """Schema for creating environment"""
    name: str
    base_url: str
    description: Optional[str] = None
    variables: Dict[str, Any] = Field(default_factory=dict)
    headers: Dict[str, str] = Field(default_factory=dict)

class EnvironmentUpdate(BaseDBModel):
    """Schema for updating environment"""
    name: Optional[str] = None
    base_url: Optional[str] = None
    description: Optional[str] = None
    variables: Optional[Dict[str, Any]] = None
    headers: Optional[Dict[str, str]] = None
    is_active: Optional[bool] = None

