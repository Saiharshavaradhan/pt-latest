"""
Base repository with common database operations
"""
from typing import TypeVar, Generic, List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

T = TypeVar('T')

class BaseRepository(Generic[T]):
    """Base repository class with common CRUD operations"""
    
    def __init__(self, database: AsyncIOMotorDatabase, collection_name: str):
        self.db = database
        self.collection = database[collection_name]
        self.collection_name = collection_name
    
    async def create(self, document: Dict[str, Any]) -> str:
        """Create a new document"""
        try:
            document['created_at'] = datetime.utcnow()
            document['updated_at'] = datetime.utcnow()
            result = await self.collection.insert_one(document)
            logger.info(f"Created document in {self.collection_name}: {result.inserted_id}")
            return str(result.inserted_id)
        except Exception as e:
            logger.error(f"Error creating document in {self.collection_name}: {e}")
            raise
    
    async def find_by_id(self, doc_id: str) -> Optional[Dict[str, Any]]:
        """Find document by ID"""
        try:
            if ObjectId.is_valid(doc_id):
                document = await self.collection.find_one({"_id": ObjectId(doc_id)})
                if document:
                    document['_id'] = str(document['_id'])
                return document
            return None
        except Exception as e:
            logger.error(f"Error finding document in {self.collection_name}: {e}")
            raise
    
    async def find_one(self, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Find one document by query"""
        try:
            document = await self.collection.find_one(query)
            if document:
                document['_id'] = str(document['_id'])
            return document
        except Exception as e:
            logger.error(f"Error finding document in {self.collection_name}: {e}")
            raise
    
    async def find_all(
        self, 
        query: Dict[str, Any] = None, 
        skip: int = 0, 
        limit: int = 100,
        sort: List[tuple] = None
    ) -> List[Dict[str, Any]]:
        """Find all documents matching query with pagination"""
        try:
            query = query or {}
            cursor = self.collection.find(query).skip(skip).limit(limit)
            
            if sort:
                cursor = cursor.sort(sort)
            else:
                cursor = cursor.sort([("created_at", -1)])
            
            documents = await cursor.to_list(length=limit)
            
            for doc in documents:
                doc['_id'] = str(doc['_id'])
            
            return documents
        except Exception as e:
            logger.error(f"Error finding documents in {self.collection_name}: {e}")
            raise
    
    async def count(self, query: Dict[str, Any] = None) -> int:
        """Count documents matching query"""
        try:
            query = query or {}
            return await self.collection.count_documents(query)
        except Exception as e:
            logger.error(f"Error counting documents in {self.collection_name}: {e}")
            raise
    
    async def update(self, doc_id: str, update_data: Dict[str, Any]) -> bool:
        """Update document by ID"""
        try:
            if not ObjectId.is_valid(doc_id):
                return False
            
            update_data['updated_at'] = datetime.utcnow()
            result = await self.collection.update_one(
                {"_id": ObjectId(doc_id)},
                {"$set": update_data}
            )
            
            logger.info(f"Updated document in {self.collection_name}: {doc_id}")
            return result.modified_count > 0
        except Exception as e:
            logger.error(f"Error updating document in {self.collection_name}: {e}")
            raise
    
    async def update_many(self, query: Dict[str, Any], update_data: Dict[str, Any]) -> int:
        """Update multiple documents"""
        try:
            update_data['updated_at'] = datetime.utcnow()
            result = await self.collection.update_many(
                query,
                {"$set": update_data}
            )
            logger.info(f"Updated {result.modified_count} documents in {self.collection_name}")
            return result.modified_count
        except Exception as e:
            logger.error(f"Error updating documents in {self.collection_name}: {e}")
            raise
    
    async def delete(self, doc_id: str) -> bool:
        """Delete document by ID"""
        try:
            if not ObjectId.is_valid(doc_id):
                return False
            
            result = await self.collection.delete_one({"_id": ObjectId(doc_id)})
            logger.info(f"Deleted document in {self.collection_name}: {doc_id}")
            return result.deleted_count > 0
        except Exception as e:
            logger.error(f"Error deleting document in {self.collection_name}: {e}")
            raise
    
    async def delete_many(self, query: Dict[str, Any]) -> int:
        """Delete multiple documents"""
        try:
            result = await self.collection.delete_many(query)
            logger.info(f"Deleted {result.deleted_count} documents in {self.collection_name}")
            return result.deleted_count
        except Exception as e:
            logger.error(f"Error deleting documents in {self.collection_name}: {e}")
            raise
    
    async def aggregate(self, pipeline: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Run aggregation pipeline"""
        try:
            cursor = self.collection.aggregate(pipeline)
            results = await cursor.to_list(length=None)
            
            for doc in results:
                if '_id' in doc and isinstance(doc['_id'], ObjectId):
                    doc['_id'] = str(doc['_id'])
            
            return results
        except Exception as e:
            logger.error(f"Error running aggregation in {self.collection_name}: {e}")
            raise

