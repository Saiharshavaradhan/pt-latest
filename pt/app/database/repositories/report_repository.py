"""
Report repository for report metadata operations
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from .base_repository import BaseRepository

class ReportRepository(BaseRepository):
    """Repository for Reports collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "reports")
    
    async def find_by_test_run(self, test_run_id: str) -> List[Dict[str, Any]]:
        """Get all reports for a test run"""
        if ObjectId.is_valid(test_run_id):
            query = {"test_run_id": ObjectId(test_run_id)}
        else:
            query = {"test_run_id": test_run_id}
        return await self.find_all(query)
    
    async def find_by_format(self, report_format: str) -> List[Dict[str, Any]]:
        """Get reports by format"""
        return await self.find_all({"report_format": report_format})

