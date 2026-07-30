#!/usr/bin/env python3
"""
Test if order insertion is working
"""
import os
from pymongo import MongoClient
from uuid import uuid4

MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'your_database_name')  # Explicitly use the correct DB

mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]
orders_collection = db['orders']

print(f"Using database: {DB_NAME}")
print(f"Orders before: {orders_collection.count_documents({})}")

# Seed a test order
order_id = str(uuid4())
test_order = {
    "id": order_id,
    "orderNumber": "ORD-PERSIST-TEST-001",
    "status": "placed",
    "retailerId": str(uuid4()),
    "retailerEmail": "persist-test@procur.in",
    "items": [{
        "sku": "SKU-PERSIST-X",
        "name": "Persist Test",
        "quantity": 5,
        "mrp": 100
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

result = orders_collection.insert_one(test_order)
print(f"Inserted: {result.inserted_id is not None}")
print(f"Orders after: {orders_collection.count_documents({})}")

# Verify it's there
found = orders_collection.find_one({"id": order_id})
print(f"Found by id: {found is not None}")

# Check by orderNumber
found_by_number = orders_collection.find_one({"orderNumber": "ORD-PERSIST-TEST-001"})
print(f"Found by orderNumber: {found_by_number is not None}")

# List all orders
all_orders = list(orders_collection.find({}, {"orderNumber": 1, "id": 1}))
print(f"\nAll orders in database:")
for o in all_orders:
    print(f"  - {o.get('orderNumber', 'NO NUMBER')} (id: {o.get('id', 'NO ID')})")

# Cleanup
orders_collection.delete_one({"id": order_id})
print(f"\nAfter cleanup: {orders_collection.count_documents({})}")
