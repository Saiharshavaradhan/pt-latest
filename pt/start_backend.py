#!/usr/bin/env python3
"""
Backend startup script for P.A.I.R. Performance Testing API
Runs on port 8004
"""

import uvicorn
from app.main import app

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8004,
        reload=True,
        log_level="info"
    )
