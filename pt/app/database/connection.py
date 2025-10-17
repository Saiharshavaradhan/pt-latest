"""
MongoDB Database Connection Module
Handles async connection lifecycle for FastAPI application
"""
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ConnectionFailure
from app.config import MONGODB_CONNECTION_STRING, MONGODB_DATABASE
import logging

logger = logging.getLogger(__name__)

class Database:
    client: AsyncIOMotorClient = None
    db = None

db = Database()

async def connect_to_mongo():
    """
    Establish connection to MongoDB on application startup
    """
    try:
        logger.info(f"Connecting to MongoDB: {MONGODB_DATABASE}")
        db.client = AsyncIOMotorClient(MONGODB_CONNECTION_STRING)
        db.db = db.client[MONGODB_DATABASE]
        
        # Test connection
        await db.client.admin.command('ping')
        logger.info(f"✓ Successfully connected to MongoDB database: {MONGODB_DATABASE}")
        
    except ConnectionFailure as e:
        logger.error(f"✗ Failed to connect to MongoDB: {e}")
        raise
    except Exception as e:
        logger.error(f"✗ Unexpected error connecting to MongoDB: {e}")
        raise

async def close_mongo_connection():
    """
    Close MongoDB connection on application shutdown
    """
    try:
        if db.client is not None:
            db.client.close()
            logger.info("✓ MongoDB connection closed")
    except Exception as e:
        logger.error(f"✗ Error closing MongoDB connection: {e}")

def get_database():
    """
    Get database instance for dependency injection
    """
    return db.db

async def check_db_health():
    """
    Health check for MongoDB connection
    """
    try:
        if db.client is not None:
            await db.client.admin.command('ping')
            return {"status": "healthy", "database": MONGODB_DATABASE}
        return {"status": "disconnected"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}