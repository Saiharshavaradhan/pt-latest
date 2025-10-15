"""
Database initialization script
Creates collections and indexes for optimal performance
"""
from motor.motor_asyncio import AsyncIOMotorDatabase
import logging

logger = logging.getLogger(__name__)

async def create_indexes(db: AsyncIOMotorDatabase):
    """Create indexes for all collections"""
    
    try:
        # Projects Collection Indexes
        await db.projects.create_index("project_name", unique=True)
        await db.projects.create_index("owner")
        await db.projects.create_index("is_active")
        await db.projects.create_index([("created_at", -1)])
        logger.info("✓ Created indexes for 'projects' collection")
        
        # Environments Collection Indexes
        await db.environments.create_index("name", unique=True)
        await db.environments.create_index("is_active")
        logger.info("✓ Created indexes for 'environments' collection")
        
        # Test Configurations Collection Indexes
        await db.test_configurations.create_index("config_name")
        await db.test_configurations.create_index("project_id")
        await db.test_configurations.create_index("environment_id")
        await db.test_configurations.create_index("tool")
        await db.test_configurations.create_index("is_active")
        await db.test_configurations.create_index([("created_at", -1)])
        logger.info("✓ Created indexes for 'test_configurations' collection")
        
        # Test Runs Collection Indexes (Critical for performance)
        await db.test_runs.create_index("run_id", unique=True)
        await db.test_runs.create_index("project_id")
        await db.test_runs.create_index("environment_id")
        await db.test_runs.create_index("config_id")
        await db.test_runs.create_index("status")
        await db.test_runs.create_index("tool")
        await db.test_runs.create_index("tester")
        await db.test_runs.create_index([("created_at", -1)])
        await db.test_runs.create_index([("started_at", -1)])
        await db.test_runs.create_index([("completed_at", -1)])
        # Compound indexes for common queries
        await db.test_runs.create_index([("project_id", 1), ("status", 1)])
        await db.test_runs.create_index([("project_id", 1), ("created_at", -1)])
        await db.test_runs.create_index([("tool", 1), ("status", 1)])
        logger.info("✓ Created indexes for 'test_runs' collection")
        
        # Test Results Collection Indexes (Time-series data)
        await db.test_results.create_index("test_run_id")
        await db.test_results.create_index([("timestamp", 1)])
        await db.test_results.create_index([("test_run_id", 1), ("timestamp", 1)])
        await db.test_results.create_index("endpoint")
        logger.info("✓ Created indexes for 'test_results' collection")
        
        # Baselines Collection Indexes
        await db.baselines.create_index("baseline_name")
        await db.baselines.create_index("project_id")
        await db.baselines.create_index("test_run_id")
        await db.baselines.create_index("version")
        await db.baselines.create_index("environment")
        await db.baselines.create_index("is_active")
        await db.baselines.create_index([("project_id", 1), ("environment", 1), ("is_active", 1)])
        await db.baselines.create_index([("approved_at", -1)])
        logger.info("✓ Created indexes for 'baselines' collection")
        
        # Reports Collection Indexes
        await db.reports.create_index("test_run_id")
        await db.reports.create_index("report_format")
        await db.reports.create_index([("created_at", -1)])
        logger.info("✓ Created indexes for 'reports' collection")
        
        # Test Scripts Collection Indexes
        await db.test_scripts.create_index([("script_name", 1), ("version", 1)])
        await db.test_scripts.create_index("tool")
        await db.test_scripts.create_index("author")
        await db.test_scripts.create_index("is_active")
        logger.info("✓ Created indexes for 'test_scripts' collection")
        
        logger.info("✓ All database indexes created successfully")
        
    except Exception as e:
        logger.error(f"✗ Error creating indexes: {e}")
        raise

async def create_collections(db: AsyncIOMotorDatabase):
    """Create collections with validation rules"""
    
    try:
        # Get list of existing collections
        existing_collections = await db.list_collection_names()
        
        # Projects Collection
        if "projects" not in existing_collections:
            await db.create_collection("projects")
            logger.info("✓ Created 'projects' collection")
        
        # Environments Collection
        if "environments" not in existing_collections:
            await db.create_collection("environments")
            logger.info("✓ Created 'environments' collection")
        
        # Test Configurations Collection
        if "test_configurations" not in existing_collections:
            await db.create_collection("test_configurations")
            logger.info("✓ Created 'test_configurations' collection")
        
        # Test Runs Collection
        if "test_runs" not in existing_collections:
            await db.create_collection("test_runs")
            logger.info("✓ Created 'test_runs' collection")
        
        # Test Results Collection (Time-series optimized)
        if "test_results" not in existing_collections:
            await db.create_collection("test_results")
            logger.info("✓ Created 'test_results' collection")
        
        # Baselines Collection
        if "baselines" not in existing_collections:
            await db.create_collection("baselines")
            logger.info("✓ Created 'baselines' collection")
        
        # Reports Collection
        if "reports" not in existing_collections:
            await db.create_collection("reports")
            logger.info("✓ Created 'reports' collection")
        
        # Test Scripts Collection
        if "test_scripts" not in existing_collections:
            await db.create_collection("test_scripts")
            logger.info("✓ Created 'test_scripts' collection")
        
        logger.info("✓ All collections created/verified successfully")
        
    except Exception as e:
        logger.error(f"✗ Error creating collections: {e}")
        raise

async def seed_initial_data(db: AsyncIOMotorDatabase):
    """Seed initial data (optional)"""
    try:
        # Check if we need to seed data
        project_count = await db.projects.count_documents({})
        
        if project_count == 0:
            # Seed a default project
            await db.projects.insert_one({
                "project_name": "Default Project",
                "description": "Default project for testing",
                "owner": "admin",
                "is_active": True,
                "tags": ["default"]
            })
            logger.info("✓ Seeded default project")
        
        # Check environments
        env_count = await db.environments.count_documents({})
        
        if env_count == 0:
            # Seed default environments
            environments = [
                {
                    "name": "local",
                    "base_url": "http://localhost:8000",
                    "description": "Local development environment",
                    "is_active": True
                },
                {
                    "name": "staging",
                    "base_url": "https://staging.example.com",
                    "description": "Staging environment",
                    "is_active": True
                },
                {
                    "name": "production",
                    "base_url": "https://api.example.com",
                    "description": "Production environment",
                    "is_active": True
                }
            ]
            await db.environments.insert_many(environments)
            logger.info("✓ Seeded default environments")
        
        logger.info("✓ Initial data seeding completed")
        
    except Exception as e:
        logger.error(f"✗ Error seeding data: {e}")
        raise

async def initialize_database(db: AsyncIOMotorDatabase, seed_data: bool = False):
    """Initialize database with collections, indexes, and optional seed data"""
    logger.info("Starting database initialization...")
    
    try:
        # Step 1: Create collections
        await create_collections(db)
        
        # Step 2: Create indexes
        await create_indexes(db)
        
        # Step 3: Seed initial data (optional)
        if seed_data:
            await seed_initial_data(db)
        
        logger.info("✓ Database initialization completed successfully!")
        return True
        
    except Exception as e:
        logger.error(f"✗ Database initialization failed: {e}")
        raise

async def drop_all_collections(db: AsyncIOMotorDatabase):
    """Drop all collections (USE WITH CAUTION!)"""
    logger.warning("⚠️  Dropping all collections...")
    
    collections = await db.list_collection_names()
    
    for collection_name in collections:
        await db.drop_collection(collection_name)
        logger.info(f"Dropped collection: {collection_name}")
    
    logger.info("✓ All collections dropped")

async def reset_database(db: AsyncIOMotorDatabase, seed_data: bool = True):
    """Reset database (drop and recreate)"""
    await drop_all_collections(db)
    await initialize_database(db, seed_data=seed_data)

