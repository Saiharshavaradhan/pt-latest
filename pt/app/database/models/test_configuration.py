"""
Test Configuration model for reusable test scenarios
"""
from pydantic import Field
from typing import Optional, Dict, Any, List
from enum import Enum
from .base import BaseDBModel, PyObjectId

class ToolType(str, Enum):
    """Supported performance testing tools"""
    JMETER = "jmeter"
    LOCUST = "locust"
    K6 = "k6"
    LIGHTHOUSE = "lighthouse"

class ScenarioType(str, Enum):
    """Test scenario types"""
    LOAD = "load"
    STRESS = "stress"
    SPIKE = "spike"
    ENDURANCE = "endurance"
    SMOKE = "smoke"

class ExecutionMode(str, Enum):
    """Test execution modes"""
    LOCAL = "local"
    DISTRIBUTED = "distributed"
    CLOUD = "cloud"

class LoadConfig(BaseDBModel):
    """Load configuration parameters"""
    concurrent_users: int = Field(..., description="Number of virtual users/threads")
    ramp_up_time: Optional[int] = Field(None, description="Ramp-up time in seconds")
    duration: Optional[int] = Field(None, description="Test duration in seconds")
    iterations: Optional[int] = Field(None, description="Number of iterations")
    spawn_rate: Optional[int] = Field(None, description="User spawn rate (users/sec)")
    think_time: Optional[int] = Field(None, description="Think time between requests (seconds)")
    request_rate: Optional[str] = Field(None, description="Request rate pattern")

class AuthConfig(BaseDBModel):
    """Authentication configuration"""
    auth_type: Optional[str] = Field(None, description="Authentication type")
    headers: Dict[str, str] = Field(default_factory=dict, description="Auth headers")
    token: Optional[str] = Field(None, description="Auth token")
    credentials: Optional[Dict[str, str]] = Field(None, description="Credentials")

class SLAConfig(BaseDBModel):
    """SLA and assertion configuration"""
    expected_status_codes: List[int] = Field(default_factory=lambda: [200], description="Expected HTTP status codes")
    max_response_time: Optional[int] = Field(None, description="Max response time in ms")
    error_tolerance_percent: Optional[float] = Field(None, description="Allowed error rate %")
    apdex_target: Optional[float] = Field(None, description="Apdex satisfaction target")

class InfrastructureConfig(BaseDBModel):
    """Infrastructure configuration for distributed runs"""
    load_generator_count: Optional[int] = Field(None, description="Number of load generators")
    regions: List[str] = Field(default_factory=list, description="Deployment regions")
    container_type: Optional[str] = Field(None, description="Container/VM type")
    cpu_limit: Optional[str] = Field(None, description="CPU limit")
    memory_limit: Optional[str] = Field(None, description="Memory limit")

class TestConfiguration(BaseDBModel):
    """Reusable test configuration template"""
    config_name: str = Field(..., description="Configuration name")
    project_id: Optional[PyObjectId] = Field(None, description="Associated project ID")
    environment_id: Optional[PyObjectId] = Field(None, description="Target environment ID")
    
    # Tool & Scenario
    tool: ToolType = Field(..., description="Performance tool to use")
    scenario_type: ScenarioType = Field(..., description="Type of test scenario")
    execution_mode: ExecutionMode = Field(default=ExecutionMode.LOCAL, description="Execution mode")
    
    # Test Script
    test_script_path: Optional[str] = Field(None, description="Path to test script file")
    test_script_content: Optional[str] = Field(None, description="Inline test script content")
    
    # Target & Load
    target_url: str = Field(..., description="Target URL/endpoint")
    protocol: str = Field(default="HTTPS", description="Protocol (HTTP/HTTPS/gRPC)")
    load_config: LoadConfig = Field(..., description="Load configuration")
    
    # Auth & Data
    auth_config: Optional[AuthConfig] = Field(None, description="Authentication config")
    input_data_path: Optional[str] = Field(None, description="Path to test data (CSV, etc.)")
    
    # SLA & Assertions
    sla_config: Optional[SLAConfig] = Field(None, description="SLA configuration")
    
    # Infrastructure
    infrastructure_config: Optional[InfrastructureConfig] = Field(None, description="Infrastructure config")
    
    # Tool-specific settings
    tool_specific_config: Dict[str, Any] = Field(default_factory=dict, description="Tool-specific settings")
    
    # Metadata
    description: Optional[str] = Field(None, description="Configuration description")
    tags: List[str] = Field(default_factory=list, description="Configuration tags")
    is_active: bool = Field(default=True, description="Active status")
    
    class Config:
        json_schema_extra = {
            "example": {
                "config_name": "API Load Test - Staging",
                "tool": "locust",
                "scenario_type": "load",
                "target_url": "https://api-staging.example.com/v1/orders",
                "load_config": {
                    "concurrent_users": 500,
                    "ramp_up_time": 300,
                    "duration": 1200,
                    "spawn_rate": 10
                },
                "sla_config": {
                    "expected_status_codes": [200, 201],
                    "max_response_time": 1500,
                    "error_tolerance_percent": 1.0
                }
            }
        }

class TestConfigurationCreate(BaseDBModel):
    """Schema for creating test configuration"""
    config_name: str
    project_id: Optional[str] = None
    environment_id: Optional[str] = None
    tool: ToolType
    scenario_type: ScenarioType
    execution_mode: ExecutionMode = ExecutionMode.LOCAL
    test_script_path: Optional[str] = None
    test_script_content: Optional[str] = None
    target_url: str
    protocol: str = "HTTPS"
    load_config: LoadConfig
    auth_config: Optional[AuthConfig] = None
    input_data_path: Optional[str] = None
    sla_config: Optional[SLAConfig] = None
    infrastructure_config: Optional[InfrastructureConfig] = None
    tool_specific_config: Dict[str, Any] = Field(default_factory=dict)
    description: Optional[str] = None
    tags: List[str] = Field(default_factory=list)

class TestConfigurationUpdate(BaseDBModel):
    """Schema for updating test configuration"""
    config_name: Optional[str] = None
    project_id: Optional[str] = None
    environment_id: Optional[str] = None
    scenario_type: Optional[ScenarioType] = None
    execution_mode: Optional[ExecutionMode] = None
    test_script_path: Optional[str] = None
    test_script_content: Optional[str] = None
    target_url: Optional[str] = None
    protocol: Optional[str] = None
    load_config: Optional[LoadConfig] = None
    auth_config: Optional[AuthConfig] = None
    input_data_path: Optional[str] = None
    sla_config: Optional[SLAConfig] = None
    infrastructure_config: Optional[InfrastructureConfig] = None
    tool_specific_config: Optional[Dict[str, Any]] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None
    is_active: Optional[bool] = None

