"""
Project repository for project-specific database operations
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from .base_repository import BaseRepository

class ProjectRepository(BaseRepository):
    """Repository for Project collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "projects")
    
    async def find_by_name(self, project_name: str) -> Optional[Dict[str, Any]]:
        """Find project by name"""
        return await self.find_one({"project_name": project_name})
    
    async def find_active_projects(self) -> List[Dict[str, Any]]:
        """Get all active projects"""
        return await self.find_all({"is_active": True})
    
    async def find_by_owner(self, owner: str) -> List[Dict[str, Any]]:
        """Find projects by owner"""
        return await self.find_all({"owner": owner})
    
    async def search_projects(self, search_term: str) -> List[Dict[str, Any]]:
        """Search projects by name or description"""
        query = {
            "$or": [
                {"project_name": {"$regex": search_term, "$options": "i"}},
                {"description": {"$regex": search_term, "$options": "i"}}
            ]
        }
        return await self.find_all(query)

