"""
Test Script repository
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from .base_repository import BaseRepository

class TestScriptRepository(BaseRepository):
    """Repository for Test Scripts collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "test_scripts")
    
    async def find_by_name(self, script_name: str) -> Optional[Dict[str, Any]]:
        """Find script by name"""
        return await self.find_one({"script_name": script_name, "is_active": True})
    
    async def find_by_tool(self, tool: str) -> List[Dict[str, Any]]:
        """Get scripts by tool"""
        return await self.find_all({"tool": tool, "is_active": True})
    
    async def find_versions(self, script_name: str) -> List[Dict[str, Any]]:
        """Get all versions of a script"""
        return await self.find_all(
            {"script_name": script_name}, 
            sort=[("version", -1)]
        )

