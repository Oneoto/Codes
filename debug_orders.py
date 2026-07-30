#!/usr/bin/env python3
"""
Debug script to check the seeded orders in MongoDB
"""
import os
from pymongo import MongoClient

MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'procur')

mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]
orders_collection = db['orders']

# Find test orders
test_orders = list(orders_collection.find({"orderNumber": {"$regex": "^ORD-TEST-BACKFILL-"}}))

print(f"Found {len(test_orders)} test orders")
for order in test_orders:
    print(f"\nOrder: {order.get('orderNumber')}")
    print(f"  ID: {order.get('id')}")
    print(f"  Totals: {order.get('totals')}")
    print(f"  feesBackfilledAt: {order.get('feesBackfilledAt', 'NOT SET')}")
    print(f"  History: {order.get('history', [])}")

# Check all orders without feesBackfilledAt
all_unstamped = list(orders_collection.find({"feesBackfilledAt": {"$exists": False}}).limit(5))
print(f"\n\nTotal unstamped orders: {orders_collection.count_documents({'feesBackfilledAt': {'$exists': False}})}")
print(f"Sample of unstamped orders:")
for order in all_unstamped:
    print(f"  - {order.get('orderNumber', 'NO NUMBER')}: platformFee={order.get('totals', {}).get('platformFee', 'N/A')}, handlingFee={order.get('totals', {}).get('handlingFee', 'N/A')}")
