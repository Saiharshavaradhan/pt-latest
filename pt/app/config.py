# app/config.py
from dotenv import load_dotenv
import os
from pathlib import Path

# Load .env file automatically
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

# API Keys
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
JMETER_PATH = os.getenv("JMETER_PATH")
K6_PATH = os.getenv("K6_PATH")

# MongoDB Configuration
MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "performance_testing")
MONGODB_USER = os.getenv("MONGODB_USER", "")
MONGODB_PASSWORD = os.getenv("MONGODB_PASSWORD", "")

# Build connection string with auth if credentials provided
if MONGODB_USER and MONGODB_PASSWORD:
    MONGODB_CONNECTION_STRING = f"mongodb://{MONGODB_USER}:{MONGODB_PASSWORD}@{MONGODB_URL.replace('mongodb://', '')}"
else:
    MONGODB_CONNECTION_STRING = MONGODB_URL

