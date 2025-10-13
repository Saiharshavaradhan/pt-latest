from pydantic import BaseModel
from typing import List, Dict, Any

class AnalyzeRequest(BaseModel):
    urls: List[str]
    test_options: List[str]
    config: Dict[str, Any]
