from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional, Union
from enum import Enum, StrEnum

class AnalyzeRequest(BaseModel):
    urls: List[str]
    test_options: List[str]
    config: Dict[str, Any]



# --- 1. Enumerations ---

class HTTPMethod(StrEnum):
    GET = "GET"
    POST = "POST"
    PUT = "PUT"
    PATCH = "PATCH"
    DELETE = "DELETE"
    OPTIONS = "OPTIONS"
    HEAD = "HEAD"

class TestType(StrEnum):
    """
    Defines the purpose or category of the test case.
    """
    API = "api"
    WEB = "web"

# --- 2. Request Payloads ---

class WebRequest(BaseModel):
    """
    Data model for defining a simple Web/Page request, typically used for
    UI performance or basic availability checks.
    """
    base_url: str = Field(
        ...,
        description="The full URL of the web page to test (e.g., 'https://www.example.com/homepage').",
        min_length=1
    )
    
    headers: Optional[Dict[str, str]] = Field(
        None,
        description="Key-value pairs for HTTP request headers (e.g., {'User-Agent': 'CustomTestAgent'})."
    )
    
    method: HTTPMethod = Field(
        HTTPMethod.GET,
        description="The HTTP method/verb. Defaults to GET for web pages."
    )
    
    timeout: Optional[float] = Field(
        None,
        gt=0,
        description="The maximum time (in seconds) to wait for the web page response."
    )

class APIRequest(BaseModel):
    """
    Data model for defining all input components of a single API request for testing.
    """
    base_url: str = Field(
        ...,
        description="The root URL of the API (e.g., 'https://api.example.com').",
        min_length=1
    )
    
    endpoint: str = Field(
        ...,
        description="The specific resource path, relative to the base URL (e.g., '/api/v1/users/{user_id}').",
        min_length=1
    )
    
    method: HTTPMethod = Field(
        ...,
        description="The HTTP method/verb to be used for the request."
    )
    
    headers: Optional[Dict[str, str]] = Field(
        None,
        description="Key-value pairs for HTTP request headers (e.g., {'Content-Type': 'application/json'})."
    )
    
    path_parameters: Optional[Dict[str, Any]] = Field(
        None,
        description="Parameters used to substitute dynamic segments in the 'endpoint' path."
    )
    
    query_parameters: Optional[Dict[str, Any]] = Field(
        None,
        description="Key-value pairs appended to the URL as query strings (e.g., '?status=active')."
    )
    
    request_body: Optional[Any] = Field(
        None,
        description="The payload data for methods like POST, PUT, or PATCH. Accepts any JSON-serializable structure (dict, list, string, etc.)."
    )
    
    pre_request_actions: Optional[List[str]] = Field(
        None,
        description="A list of names for setup functions/steps to execute before the request (e.g., 'generate_auth_token')."
    )
    
    timeout: Optional[float] = Field(
        None,
        gt=0,
        description="The maximum time (in seconds) to wait for the API response."
    )

    auth: Optional[Dict[str, Any]] = Field(
        None,
        description="Details required for authentication (e.g., {'type': 'basic', 'user': 'u', 'pass': 'p'})."
    )

# --- 3. Configuration Models ---

class TestCase(BaseModel):
    """
    A single test case definition, capable of holding either an API or Web request payload.
    """
    # Use Union to allow test_payload to be either APIRequest or WebRequest
    test_payload: Union[APIRequest, WebRequest] 
    test_type: TestType 

class ToolConfig(BaseModel):
    """
    Configuration for a specific testing tool (e.g., JMeter, Locust).
    """
    # This will hold the performance settings (users, ramp_up, duration, etc.)
    tool_config: Dict[str, Any]
    test_data: List[TestCase]

class Config(BaseModel):
    """
    Top-level configuration holding settings for all potential testing tools.
    """
    jmeter: Optional[ToolConfig]
    locust: Optional[ToolConfig]
    lighthouse: Optional[ToolConfig]
    k6: Optional[ToolConfig]

class RunTestRequest(BaseModel):
    """
    The incoming request to start a test run.
    """
    selected_tools: List[str] 
    test_config: Config