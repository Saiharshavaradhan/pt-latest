# app/config.py
from dotenv import load_dotenv
import os
from pathlib import Path

# Load .env file automatically
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
JMETER_PATH = os.getenv("JMETER_PATH")
K6_PATH = os.getenv("K6_PATH")

