"""
Test Run repository for test execution operations
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime, timedelta
from .base_repository import BaseRepository

class TestRunRepository(BaseRepository):
    """Repository for Test Runs collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "test_runs")
    
    async def find_by_run_id(self, run_id: str) -> Optional[Dict[str, Any]]:
        """Find test run by run_id"""
        return await self.find_one({"run_id": run_id})
    
    async def find_by_project(self, project_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        """Get test runs for a project"""
        if ObjectId.is_valid(project_id):
            query = {"project_id": ObjectId(project_id)}
        else:
            query = {"project_id": project_id}
        return await self.find_all(query, limit=limit)
    
    async def find_by_status(self, status: str) -> List[Dict[str, Any]]:
        """Get test runs by status"""
        return await self.find_all({"status": status})
    
    async def find_running_tests(self) -> List[Dict[str, Any]]:
        """Get currently running tests"""
        return await self.find_all({"status": "running"})
    
    async def find_by_tester(self, tester: str) -> List[Dict[str, Any]]:
        """Get test runs by tester"""
        return await self.find_all({"tester": tester})
    
    async def find_by_tool(self, tool: str) -> List[Dict[str, Any]]:
        """Get test runs by tool"""
        return await self.find_all({"tool": tool})
    
    async def find_recent_runs(self, days: int = 7, limit: int = 50) -> List[Dict[str, Any]]:
        """Get recent test runs within specified days"""
        since = datetime.utcnow() - timedelta(days=days)
        query = {"created_at": {"$gte": since}}
        return await self.find_all(query, limit=limit, sort=[("created_at", -1)])
    
    async def update_status(self, run_id: str, status: str, **kwargs) -> bool:
        """Update test run status"""
        update_data = {"status": status}
        
        if status == "running" and "started_at" not in kwargs:
            update_data["started_at"] = datetime.utcnow()
        elif status in ["completed", "failed", "cancelled"] and "completed_at" not in kwargs:
            update_data["completed_at"] = datetime.utcnow()
        
        update_data.update(kwargs)
        
        run = await self.find_by_run_id(run_id)
        if run:
            return await self.update(run['_id'], update_data)
        return False
    
    async def add_report(self, run_id: str, report_data: Dict[str, Any]) -> bool:
        """Add report to test run"""
        run = await self.find_by_run_id(run_id)
        if run:
            reports = run.get('reports', [])
            reports.append(report_data)
            return await self.update(run['_id'], {"reports": reports})
        return False
    
    async def update_logs(self, run_id: str, logs: Dict[str, Any]) -> bool:
        """Update test run logs"""
        run = await self.find_by_run_id(run_id)
        if run:
            return await self.update(run['_id'], {"logs": logs})
        return False
    
    async def update_ai_insights(self, run_id: str, insights: Dict[str, Any]) -> bool:
        """Update AI insights for test run"""
        run = await self.find_by_run_id(run_id)
        if run:
            return await self.update(run['_id'], {"ai_insights": insights})
        return False
    
    async def get_run_statistics(self, project_id: Optional[str] = None) -> Dict[str, Any]:
        """Get test run statistics"""
        pipeline = []
        
        if project_id and ObjectId.is_valid(project_id):
            pipeline.append({"$match": {"project_id": ObjectId(project_id)}})
        
        pipeline.extend([
            {
                "$group": {
                    "_id": "$status",
                    "count": {"$sum": 1},
                    "avg_duration": {"$avg": "$duration_seconds"}
                }
            }
        ])
        
        results = await self.aggregate(pipeline)
        
        stats = {
            "total": 0,
            "by_status": {},
            "avg_duration": 0
        }
        
        total_duration = 0
        total_with_duration = 0
        
        for result in results:
            status = result['_id']
            count = result['count']
            stats['total'] += count
            stats['by_status'][status] = {
                "count": count,
                "avg_duration": result.get('avg_duration', 0)
            }
            
            if result.get('avg_duration'):
                total_duration += result['avg_duration'] * count
                total_with_duration += count
        
        if total_with_duration > 0:
            stats['avg_duration'] = total_duration / total_with_duration
        
        return stats

