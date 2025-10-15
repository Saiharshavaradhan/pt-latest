"""
Test Result repository for performance metrics operations
"""
from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
from .base_repository import BaseRepository

class TestResultRepository(BaseRepository):
    """Repository for Test Results collection"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "test_results")
    
    async def find_by_test_run(self, test_run_id: str, limit: int = 1000) -> List[Dict[str, Any]]:
        """Get all results for a test run"""
        if ObjectId.is_valid(test_run_id):
            query = {"test_run_id": ObjectId(test_run_id)}
        else:
            query = {"test_run_id": test_run_id}
        return await self.find_all(query, limit=limit, sort=[("timestamp", 1)])
    
    async def create_batch(self, results: List[Dict[str, Any]]) -> List[str]:
        """Batch insert test results"""
        try:
            for result in results:
                result['created_at'] = datetime.utcnow()
                result['updated_at'] = datetime.utcnow()
            
            insert_result = await self.collection.insert_many(results)
            return [str(id) for id in insert_result.inserted_ids]
        except Exception as e:
            raise Exception(f"Error batch creating results: {e}")
    
    async def get_metrics_summary(self, test_run_id: str) -> Dict[str, Any]:
        """Get aggregated metrics summary for a test run"""
        if ObjectId.is_valid(test_run_id):
            match_query = {"test_run_id": ObjectId(test_run_id)}
        else:
            match_query = {"test_run_id": test_run_id}
        
        pipeline = [
            {"$match": match_query},
            {
                "$group": {
                    "_id": None,
                    "avg_response_time": {"$avg": "$response_time_avg"},
                    "min_response_time": {"$min": "$response_time_min"},
                    "max_response_time": {"$max": "$response_time_max"},
                    "avg_p95": {"$avg": "$response_time_p95"},
                    "avg_p99": {"$avg": "$response_time_p99"},
                    "total_requests": {"$sum": "$total_requests"},
                    "total_successful": {"$sum": "$successful_requests"},
                    "total_failed": {"$sum": "$failed_requests"},
                    "avg_rps": {"$avg": "$requests_per_second"},
                    "avg_error_rate": {"$avg": "$error_rate"},
                    "max_cpu": {"$max": "$cpu_usage"},
                    "avg_memory": {"$avg": "$memory_usage"}
                }
            }
        ]
        
        results = await self.aggregate(pipeline)
        
        if results:
            summary = results[0]
            summary.pop('_id', None)
            
            # Calculate overall error rate
            if summary.get('total_requests', 0) > 0:
                summary['overall_error_rate'] = (
                    summary.get('total_failed', 0) / summary['total_requests'] * 100
                )
            
            return summary
        
        return {}
    
    async def get_time_series_data(
        self, 
        test_run_id: str, 
        metric: str = "response_time_avg",
        interval_seconds: int = 60
    ) -> List[Dict[str, Any]]:
        """Get time-series data for visualization"""
        if ObjectId.is_valid(test_run_id):
            match_query = {"test_run_id": ObjectId(test_run_id)}
        else:
            match_query = {"test_run_id": test_run_id}
        
        pipeline = [
            {"$match": match_query},
            {"$sort": {"timestamp": 1}},
            {
                "$group": {
                    "_id": {
                        "$dateTrunc": {
                            "date": "$timestamp",
                            "unit": "second",
                            "binSize": interval_seconds
                        }
                    },
                    "value": {"$avg": f"${metric}"},
                    "count": {"$sum": 1}
                }
            },
            {"$sort": {"_id": 1}},
            {
                "$project": {
                    "_id": 0,
                    "timestamp": "$_id",
                    "value": 1,
                    "count": 1
                }
            }
        ]
        
        return await self.aggregate(pipeline)

