"""
Migration script to transfer data from runs.json to MongoDB
"""
import asyncio
import json
import os
from datetime import datetime
from pathlib import Path
import sys

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent))

from app.database.connection import connect_to_mongo, close_mongo_connection, get_database
from app.database.init_db import initialize_database
from app.database.repositories.test_run_repository import TestRunRepository
from app.database.repositories.project_repository import ProjectRepository
import logging

logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)

async def migrate_runs_from_json():
    """Migrate test runs from runs.json to MongoDB"""
    
    # Path to runs.json
    json_file_path = Path(__file__).resolve().parent.parent.parent / "runs.json"
    
    if not json_file_path.exists():
        logger.warning(f"runs.json not found at {json_file_path}. Nothing to migrate.")
        return
    
    try:
        # Connect to MongoDB
        logger.info("Connecting to MongoDB...")
        await connect_to_mongo()
        db = get_database()
        
        # Initialize database
        logger.info("Initializing database...")
        await initialize_database(db, seed_data=True)
        
        # Read existing JSON data
        logger.info(f"Reading data from {json_file_path}...")
        with open(json_file_path, 'r') as f:
            data = json.load(f)
        
        runs = data.get('runs', [])
        logger.info(f"Found {len(runs)} runs to migrate")
        
        if not runs:
            logger.info("No runs to migrate")
            return
        
        # Create repositories
        test_run_repo = TestRunRepository(db)
        project_repo = ProjectRepository(db)
        
        # Create a default project if needed
        default_project = await project_repo.find_by_name("Default Project")
        if not default_project:
            project_id = await project_repo.create({
                "project_name": "Default Project",
                "description": "Migrated from runs.json",
                "owner": "system",
                "is_active": True,
                "tags": ["migrated"]
            })
            logger.info(f"Created default project with ID: {project_id}")
        else:
            project_id = default_project['_id']
        
        # Migrate each run
        migrated_count = 0
        skipped_count = 0
        
        for run in runs:
            try:
                run_id = run.get('run_id')
                
                # Check if already migrated
                existing = await test_run_repo.find_by_run_id(run_id)
                if existing:
                    logger.info(f"Run {run_id} already exists, skipping...")
                    skipped_count += 1
                    continue
                
                # Map JSON structure to MongoDB schema
                mongo_run = {
                    "run_id": run_id,
                    "project_id": project_id,
                    "test_name": run.get('run_id', 'Unnamed Test'),
                    "tool": _extract_tool_from_run(run),
                    "status": run.get('status', 'completed'),
                    "tester": run.get('tester', 'unknown'),
                    "reports": run.get('reports', []),
                    "test_options": run.get('test_options', []),
                    "logs": run.get('logs', {}),
                    "ai_insights": run.get('ai_insights', {}),
                    "overall_summary": run.get('overall_summary'),
                    "response": run.get('response', {}),
                    "estimated_duration_seconds": run.get('estimatedDurationSeconds'),
                    "config_snapshot": {},
                    "tags": ["migrated"],
                    "labels": {"source": "runs.json"}
                }
                
                # Parse timestamp
                if 'timestamp' in run:
                    try:
                        mongo_run['created_at'] = datetime.fromisoformat(run['timestamp'].replace('Z', '+00:00'))
                    except:
                        mongo_run['created_at'] = datetime.utcnow()
                
                # Parse completed_at
                if 'completedAt' in run and run['completedAt']:
                    try:
                        mongo_run['completed_at'] = datetime.fromisoformat(run['completedAt'].replace('Z', '+00:00'))
                    except:
                        pass
                
                # Create the run
                inserted_id = await test_run_repo.create(mongo_run)
                logger.info(f"✓ Migrated run {run_id} -> {inserted_id}")
                migrated_count += 1
                
            except Exception as e:
                logger.error(f"✗ Error migrating run {run.get('run_id', 'unknown')}: {e}")
                continue
        
        logger.info(f"""
        Migration Summary:
        - Total runs in JSON: {len(runs)}
        - Successfully migrated: {migrated_count}
        - Skipped (already exist): {skipped_count}
        - Failed: {len(runs) - migrated_count - skipped_count}
        """)
        
        # Create backup of runs.json
        backup_path = json_file_path.parent / f"runs.json.backup.{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        import shutil
        shutil.copy(json_file_path, backup_path)
        logger.info(f"✓ Backup created at {backup_path}")
        
        logger.info("✓ Migration completed successfully!")
        
    except Exception as e:
        logger.error(f"✗ Migration failed: {e}")
        raise
    finally:
        await close_mongo_connection()

def _extract_tool_from_run(run: dict) -> str:
    """Extract tool type from run data"""
    test_options = run.get('test_options', [])
    
    if 'jmeter' in test_options or any('jmeter' in str(opt).lower() for opt in test_options):
        return 'jmeter'
    elif 'locust' in test_options or any('locust' in str(opt).lower() for opt in test_options):
        return 'locust'
    elif 'k6' in test_options or any('k6' in str(opt).lower() for opt in test_options):
        return 'k6'
    elif 'lighthouse' in test_options or any('lighthouse' in str(opt).lower() for opt in test_options):
        return 'lighthouse'
    
    # Check in reports
    reports = run.get('reports', [])
    if reports:
        for report in reports:
            tool = report.get('tool', '').lower()
            if tool in ['jmeter', 'locust', 'k6', 'lighthouse']:
                return tool
    
    return 'unknown'

async def verify_migration():
    """Verify the migration was successful"""
    try:
        await connect_to_mongo()
        db = get_database()
        
        test_run_repo = TestRunRepository(db)
        
        # Count migrated runs
        all_runs = await test_run_repo.find_all(limit=1000)
        migrated_runs = [r for r in all_runs if 'migrated' in r.get('tags', [])]
        
        logger.info(f"""
        Verification Results:
        - Total runs in MongoDB: {len(all_runs)}
        - Migrated runs: {len(migrated_runs)}
        """)
        
        # Show sample
        if all_runs:
            logger.info(f"Sample run: {all_runs[0].get('run_id')}")
        
    except Exception as e:
        logger.error(f"✗ Verification failed: {e}")
    finally:
        await close_mongo_connection()

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Migrate runs.json to MongoDB')
    parser.add_argument('--verify', action='store_true', help='Verify migration')
    args = parser.parse_args()
    
    if args.verify:
        asyncio.run(verify_migration())
    else:
        asyncio.run(migrate_runs_from_json())

