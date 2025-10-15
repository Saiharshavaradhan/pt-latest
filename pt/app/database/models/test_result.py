"""
Test Result model for storing performance metrics
"""
from pydantic import Field
from typing import Optional, Dict, Any, List
from datetime import datetime
from .base import BaseDBModel, PyObjectId

class TestResult(BaseDBModel):
    """Performance test results and metrics"""
    test_run_id: PyObjectId = Field(..., description="Associated test run ID")
    
    # Time-series metrics
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Metric timestamp")
    
    # Response Time Metrics
    response_time_avg: Optional[float] = Field(None, description="Average response time (ms)")
    response_time_min: Optional[float] = Field(None, description="Min response time (ms)")
    response_time_max: Optional[float] = Field(None, description="Max response time (ms)")
    response_time_p50: Optional[float] = Field(None, description="50th percentile (ms)")
    response_time_p95: Optional[float] = Field(None, description="95th percentile (ms)")
    response_time_p99: Optional[float] = Field(None, description="99th percentile (ms)")
    
    # Throughput Metrics
    requests_per_second: Optional[float] = Field(None, description="Requests per second")
    total_requests: Optional[int] = Field(None, description="Total requests")
    successful_requests: Optional[int] = Field(None, description="Successful requests")
    failed_requests: Optional[int] = Field(None, description="Failed requests")
    
    # Error Metrics
    error_rate: Optional[float] = Field(None, description="Error rate percentage")
    error_types: Dict[str, int] = Field(default_factory=dict, description="Error breakdown by type")
    
    # Resource Metrics
    cpu_usage: Optional[float] = Field(None, description="CPU usage percentage")
    memory_usage: Optional[float] = Field(None, description="Memory usage (MB)")
    network_io: Optional[float] = Field(None, description="Network I/O (MB/s)")
    
    # Tool-specific Metrics
    tool_specific_metrics: Dict[str, Any] = Field(default_factory=dict, description="Tool-specific data")
    
    # Lighthouse-specific
    lighthouse_scores: Optional[Dict[str, float]] = Field(None, description="Lighthouse category scores")
    core_web_vitals: Optional[Dict[str, float]] = Field(None, description="Core Web Vitals metrics")
    
    # Request Details
    endpoint: Optional[str] = Field(None, description="Endpoint being tested")
    http_method: Optional[str] = Field(None, description="HTTP method")
    status_codes: Dict[int, int] = Field(default_factory=dict, description="Status code distribution")
    
    # Additional Context
    virtual_users: Optional[int] = Field(None, description="Number of virtual users at this point")
    iteration: Optional[int] = Field(None, description="Iteration number")
    
    class Config:
        json_schema_extra = {
            "example": {
                "test_run_id": "507f1f77bcf86cd799439011",
                "timestamp": "2025-10-14T10:30:00Z",
                "response_time_avg": 245.5,
                "response_time_p95": 450.2,
                "requests_per_second": 150.3,
                "total_requests": 1500,
                "successful_requests": 1485,
                "failed_requests": 15,
                "error_rate": 1.0
            }
        }

class TestResultCreate(BaseDBModel):
    """Schema for creating test result"""
    test_run_id: str
    timestamp: Optional[datetime] = None
    response_time_avg: Optional[float] = None
    response_time_min: Optional[float] = None
    response_time_max: Optional[float] = None
    response_time_p50: Optional[float] = None
    response_time_p95: Optional[float] = None
    response_time_p99: Optional[float] = None
    requests_per_second: Optional[float] = None
    total_requests: Optional[int] = None
    successful_requests: Optional[int] = None
    failed_requests: Optional[int] = None
    error_rate: Optional[float] = None
    error_types: Dict[str, int] = Field(default_factory=dict)
    cpu_usage: Optional[float] = None
    memory_usage: Optional[float] = None
    network_io: Optional[float] = None
    tool_specific_metrics: Dict[str, Any] = Field(default_factory=dict)
    lighthouse_scores: Optional[Dict[str, float]] = None
    core_web_vitals: Optional[Dict[str, float]] = None
    endpoint: Optional[str] = None
    http_method: Optional[str] = None
    status_codes: Dict[int, int] = Field(default_factory=dict)
    virtual_users: Optional[int] = None
    iteration: Optional[int] = None

class TestResultBatch(BaseDBModel):
    """Schema for batch inserting test results"""
    results: List[TestResultCreate] = Field(..., description="List of results to insert")

