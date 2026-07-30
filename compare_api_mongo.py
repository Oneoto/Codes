#!/usr/bin/env python3
"""
Compare what the API sees vs what MongoDB has
"""
import os
import requests
from pymongo import MongoClient
from uuid import uuid4

MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = 'your_database_name'  # Explicitly use the correct DB
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_URL = f"{BASE_URL}/api"

ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]
orders_collection = db['orders']

# Login as admin
session = requests.Session()
resp = session.post(f"{API_URL}/admin/auth/login", json={
    "username": ADMIN_USERNAME,
    "password": ADMIN_PASSWORD
})
print(f"Admin login: {resp.status_code}")

# Get API view
resp = session.get(f"{API_URL}/admin/backfill-order-fees")
api_data = resp.json()
print(f"\nAPI says:")
print(f"  totalOrdersInDb: {api_data.get('totalOrdersInDb')}")
print(f"  alreadyStamped: {api_data.get('alreadyStamped')}")
print(f"  eligibleCount: {api_data.get('eligibleCount')}")

# Get MongoDB view
total_in_mongo = orders_collection.count_documents({})
stamped_in_mongo = orders_collection.count_documents({"feesBackfilledAt": {"$exists": True}})
unstamped_in_mongo = orders_collection.count_documents({"feesBackfilledAt": {"$exists": False}})

print(f"\nMongoDB says:")
print(f"  total orders: {total_in_mongo}")
print(f"  stamped: {stamped_in_mongo}")
print(f"  unstamped: {unstamped_in_mongo}")

# Check if any orders need backfill
print(f"\nOrders in MongoDB:")
for order in orders_collection.find({}, {"orderNumber": 1, "totals": 1, "feesBackfilledAt": 1}):
    totals = order.get('totals', {})
    pf = totals.get('platformFee', 0)
    hf = totals.get('handlingFee', 0)
    stamped = 'feesBackfilledAt' in order
    needs_backfill = (pf == 0 or hf == 0) and not stamped
    print(f"  {order.get('orderNumber')}: pf={pf}, hf={hf}, stamped={stamped}, needs_backfill={needs_backfill}")
