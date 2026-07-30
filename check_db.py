#!/usr/bin/env python3
"""
Check which database has orders
"""
import os
from pymongo import MongoClient

MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')

mongo_client = MongoClient(MONGO_URL)

# Check both databases
for db_name in ['procur', 'your_database_name']:
    db = mongo_client[db_name]
    count = db['orders'].count_documents({})
    print(f"Database '{db_name}': {count} orders")
    
    # Show sample order
    if count > 0:
        sample = db['orders'].find_one()
        print(f"  Sample order: {sample.get('orderNumber', 'NO NUMBER')}")
