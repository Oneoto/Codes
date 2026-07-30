#!/usr/bin/env python3
"""
Debug test - seed an order and check if it's detected
"""
import os
import requests
from pymongo import MongoClient
from uuid import uuid4

MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'procur')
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

# Check preview before seeding
resp = session.get(f"{API_URL}/admin/backfill-order-fees")
data = resp.json()
print(f"\nBefore seeding:")
print(f"  eligibleCount: {data.get('eligibleCount')}")
print(f"  alreadyStamped: {data.get('alreadyStamped')}")
print(f"  totalOrdersInDb: {data.get('totalOrdersInDb')}")

# Seed a legacy order
order_id = str(uuid4())
retailer_id = str(uuid4())

legacy_order = {
    "id": order_id,
    "orderNumber": "ORD-DEBUG-TEST-001",
    "status": "placed",
    "retailerId": retailer_id,
    "retailerEmail": "debug-test@procur.in",
    "items": [{
        "sku": "SKU-DEBUG-X",
        "name": "Debug Product",
        "quantity": 5,
        "mrp": 100,
        "color": None,
        "size": None
    }],
    "totals": {
        "subtotal": 500,
        "gst": 90,
        "platformFee": 0,
        "handlingFee": 0,
        "shipping": 0,
        "discount": 0,
        "total": 590,
        "totalCount": 5
    },
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
}

result = orders_collection.insert_one(legacy_order)
print(f"\nSeeded order: {order_id}")

# Verify it's in the database
order_in_db = orders_collection.find_one({"id": order_id})
print(f"Order in DB: {order_in_db is not None}")
if order_in_db:
    print(f"  platformFee: {order_in_db.get('totals', {}).get('platformFee')}")
    print(f"  handlingFee: {order_in_db.get('totals', {}).get('handlingFee')}")
    print(f"  feesBackfilledAt: {order_in_db.get('feesBackfilledAt', 'NOT SET')}")

# Check preview after seeding
resp = session.get(f"{API_URL}/admin/backfill-order-fees")
data = resp.json()
print(f"\nAfter seeding:")
print(f"  eligibleCount: {data.get('eligibleCount')}")
print(f"  alreadyStamped: {data.get('alreadyStamped')}")
print(f"  totalOrdersInDb: {data.get('totalOrdersInDb')}")
print(f"  preview length: {len(data.get('preview', []))}")

# Check if our order is in the preview
preview = data.get('preview', [])
our_order_in_preview = any(p.get('id') == order_id for p in preview)
print(f"  Our order in preview: {our_order_in_preview}")

# Try to backfill
print(f"\nAttempting backfill...")
resp = session.post(f"{API_URL}/admin/backfill-order-fees", json={"confirm": "BACKFILL-FEES"})
result = resp.json()
print(f"  Status: {resp.status_code}")
print(f"  Updated: {result.get('updated')}")
print(f"  Skipped: {result.get('skipped')}")

# Check order after backfill
order_after = orders_collection.find_one({"id": order_id})
print(f"\nOrder after backfill:")
if order_after:
    print(f"  platformFee: {order_after.get('totals', {}).get('platformFee')}")
    print(f"  handlingFee: {order_after.get('totals', {}).get('handlingFee')}")
    print(f"  total: {order_after.get('totals', {}).get('total')}")
    print(f"  feesBackfilledAt: {order_after.get('feesBackfilledAt', 'NOT SET')}")

# Cleanup
print(f"\nCleaning up...")
orders_collection.delete_one({"id": order_id})
print("Done")
