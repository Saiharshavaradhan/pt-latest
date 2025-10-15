"""
Test Configuration repository
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from .base_repository import BaseRepository

class TestConfigurationRepository(BaseRepository):
    """Repository for Test Configurations collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "test_configurations")
    
    async def find_by_name(self, config_name: str) -> Optional[Dict[str, Any]]:
        """Find configuration by name"""
        return await self.find_one({"config_name": config_name})
    
    async def find_by_project(self, project_id: str) -> List[Dict[str, Any]]:
        """Get configurations for a project"""
        if ObjectId.is_valid(project_id):
            query = {"project_id": ObjectId(project_id)}
        else:
            query = {"project_id": project_id}
        return await self.find_all(query)
    
    async def find_by_tool(self, tool: str) -> List[Dict[str, Any]]:
        """Get configurations by tool"""
        return await self.find_all({"tool": tool})
    
    async def find_active_configs(self) -> List[Dict[str, Any]]:
        """Get all active configurations"""
        return await self.find_all({"is_active": True})

