"""
Environment repository for environment-specific operations
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from .base_repository import BaseRepository

class EnvironmentRepository(BaseRepository):
    """Repository for Environments collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "environments")
    
    async def find_by_name(self, name: str) -> Optional[Dict[str, Any]]:
        """Find environment by name"""
        return await self.find_one({"name": name})
    
    async def find_active_environments(self) -> List[Dict[str, Any]]:
        """Get all active environments"""
        return await self.find_all({"is_active": True})

