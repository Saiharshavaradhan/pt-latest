"""
Baseline repository for performance baseline operations
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from .base_repository import BaseRepository

class BaselineRepository(BaseRepository):
    """Repository for Baselines collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "baselines")
    
    async def find_by_project(self, project_id: str) -> List[Dict[str, Any]]:
        """Get baselines for a project"""
        if ObjectId.is_valid(project_id):
            query = {"project_id": ObjectId(project_id)}
        else:
            query = {"project_id": project_id}
        return await self.find_all(query)
    
    async def find_by_version(self, version: str) -> Optional[Dict[str, Any]]:
        """Find baseline by version"""
        return await self.find_one({"version": version, "is_active": True})
    
    async def find_active_baseline(self, project_id: str, environment: str) -> Optional[Dict[str, Any]]:
        """Get active baseline for project and environment"""
        if ObjectId.is_valid(project_id):
            query = {
                "project_id": ObjectId(project_id),
                "environment": environment,
                "is_active": True
            }
        else:
            query = {
                "project_id": project_id,
                "environment": environment,
                "is_active": True
            }
        
        results = await self.find_all(query, limit=1, sort=[("approved_at", -1)])
        return results[0] if results else None

