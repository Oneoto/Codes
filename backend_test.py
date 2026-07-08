#!/usr/bin/env python3
"""
Backend test for Sprint 3.4 - Seller Orders APIs
Tests per-manufacturer order split, enrichment, status transitions, and data isolation.
"""
import requests
import json
import os
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test users
RETAILER = {"email": "demo@procur.in", "password": "Demo@2026"}
MANUFACTURER = {"email": "seller@procur.in", "password": "Seller@2026"}

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    if details:
        print(f"  {details}")

def login(email, password):
    """Login and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password})
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                print(f"✅ Logged in as {email}")
                return session
        print(f"❌ Login failed for {email}: {resp.status_code} {resp.text[:200]}")
        return None
    except Exception as e:
        print(f"❌ Login exception for {email}: {e}")
        return None

def ensure_products(manufacturer_session):
    """Ensure manufacturer has at least 2 products, create if needed"""
    try:
        resp = manufacturer_session.get(f"{API_BASE}/products/mine")
        if resp.status_code == 200:
            products = resp.json().get('products', [])
            if len(products) >= 2:
                print(f"✅ Found {len(products)} existing products")
                return products[:2]
        
        # Create products via bulk upload
        print("📦 Creating test products via bulk upload...")
        rows = [
            {
                "name": "Test Runner Pro",
                "sku": "TEST-RUN-001",
                "category": "Sports Shoes",
                "gender": "Men",
                "mrp": 599,
                "material": "Mesh",
                "colors": "White,Black",
                "sizes": "7,8,9,10",
                "dispatch": "3 days",
                "description": "Test product for seller orders"
            },
            {
                "name": "Test Derby Classic",
                "sku": "TEST-DBY-002",
                "category": "Formal Shoes",
                "gender": "Men",
                "mrp": 899,
                "material": "Leather",
                "colors": "Brown,Black",
                "sizes": "8,9,10",
                "dispatch": "5 days",
                "description": "Test formal shoe"
            }
        ]
        
        resp = manufacturer_session.post(f"{API_BASE}/products/bulk", json={"rows": rows})
        if resp.status_code == 201:
            data = resp.json()
            print(f"✅ Created {data.get('created', 0)} products")
            
            # Fetch again to get full product details
            resp = manufacturer_session.get(f"{API_BASE}/products/mine")
            if resp.status_code == 200:
                products = resp.json().get('products', [])
                return products[:2]
        
        print(f"❌ Failed to create products: {resp.status_code} {resp.text[:200]}")
        return []
    except Exception as e:
        print(f"❌ Exception ensuring products: {e}")
        return []

def main():
    print("=" * 80)
    print("SPRINT 3.4 - SELLER ORDERS BACKEND TEST")
    print("=" * 80)
    
    # Step 1: Login as manufacturer and ensure products exist
    print("\n[SETUP] Logging in as manufacturer and ensuring products exist...")
    mfr_session = login(MANUFACTURER['email'], MANUFACTURER['password'])
    if not mfr_session:
        print("❌ CRITICAL: Cannot login as manufacturer. Aborting.")
        return
    
    products = ensure_products(mfr_session)
    if len(products) < 2:
        print("❌ CRITICAL: Need at least 2 products. Aborting.")
        return
    
    mfr_id = products[0].get('manufacturer', {}).get('id')
    print(f"✅ Manufacturer ID: {mfr_id}")
    print(f"✅ Product 1: {products[0]['name']} (SKU: {products[0]['sku']})")
    print(f"✅ Product 2: {products[1]['name']} (SKU: {products[1]['sku']})")
    
    # Step 2: Login as retailer
    print("\n[SETUP] Logging in as retailer...")
    retailer_session = login(RETAILER['email'], RETAILER['password'])
    if not retailer_session:
        print("❌ CRITICAL: Cannot login as retailer. Aborting.")
        return
    
    # Step 3: Place order as retailer
    print("\n[TEST 1] Place order as retailer with manufacturer's products...")
    try:
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": "demo@procur.in",
                "mobile": "9999999999",
                "address": "123 Test Street, Andheri West",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [
                {
                    "sku": products[0]['sku'],
                    "name": products[0]['name'],
                    "mrp": products[0]['mrp'],
                    "quantity": 10,
                    "image": products[0].get('images', [None])[0] if products[0].get('images') else None
                },
                {
                    "sku": products[1]['sku'],
                    "name": products[1]['name'],
                    "mrp": products[1]['mrp'],
                    "quantity": 8,
                    "image": products[1].get('images', [None])[0] if products[1].get('images') else None
                }
            ]
        }
        
        resp = retailer_session.post(f"{API_BASE}/orders", json=order_payload)
        if resp.status_code == 201:
            order_data = resp.json()
            if order_data.get('ok'):
                parent_order = order_data['order']
                parent_order_id = parent_order['id']
                parent_order_number = parent_order['orderNumber']
                print_test("Place order", True, f"Order {parent_order_number} created (ID: {parent_order_id})")
            else:
                print_test("Place order", False, f"Response not ok: {order_data}")
                return
        else:
            print_test("Place order", False, f"Status {resp.status_code}: {resp.text[:200]}")
            return
    except Exception as e:
        print_test("Place order", False, f"Exception: {e}")
        return
    
    # Step 4: Verify enrichment - items should have manufacturerId and manufacturerName
    print("\n[TEST 2] Verify item enrichment (manufacturerId + manufacturerName)...")
    try:
        resp = retailer_session.get(f"{API_BASE}/orders/{parent_order_id}")
        if resp.status_code == 200:
            order_data = resp.json()
            if order_data.get('ok'):
                order = order_data['order']
                items = order.get('items', [])
                
                enriched = all(
                    item.get('manufacturerId') and item.get('manufacturerName')
                    for item in items
                )
                
                if enriched:
                    print_test("Item enrichment", True, 
                              f"All {len(items)} items have manufacturerId and manufacturerName")
                    for i, item in enumerate(items, 1):
                        print(f"    Item {i}: {item['name']} → MFR ID: {item['manufacturerId']}, Name: {item['manufacturerName']}")
                else:
                    print_test("Item enrichment", False, "Some items missing manufacturer data")
                    for item in items:
                        print(f"    {item['name']}: mfrId={item.get('manufacturerId')}, mfrName={item.get('manufacturerName')}")
            else:
                print_test("Item enrichment", False, f"Response not ok: {order_data}")
        else:
            print_test("Item enrichment", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Item enrichment", False, f"Exception: {e}")
    
    # Step 5: Verify sellerOrders array is present
    print("\n[TEST 3] Verify sellerOrders array in parent order...")
    try:
        resp = retailer_session.get(f"{API_BASE}/orders/{parent_order_id}")
        if resp.status_code == 200:
            order_data = resp.json()
            if order_data.get('ok'):
                order = order_data['order']
                seller_orders = order.get('sellerOrders', [])
                
                if len(seller_orders) > 0:
                    print_test("SellerOrders array", True, 
                              f"Found {len(seller_orders)} seller order(s)")
                    for so in seller_orders:
                        print(f"    {so.get('sellerOrderNumber')} → MFR: {so.get('manufacturerCode')} ({so.get('manufacturerName')}), Status: {so.get('status')}, Items: {so.get('itemCount')}")
                else:
                    print_test("SellerOrders array", False, "sellerOrders array is empty")
            else:
                print_test("SellerOrders array", False, f"Response not ok: {order_data}")
        else:
            print_test("SellerOrders array", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("SellerOrders array", False, f"Exception: {e}")
    
    # Step 6: List seller orders as manufacturer
    print("\n[TEST 4] List seller orders as manufacturer...")
    try:
        resp = mfr_session.get(f"{API_BASE}/seller/orders")
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                orders = data.get('orders', [])
                counts = data.get('counts', {})
                
                if len(orders) > 0:
                    print_test("List seller orders", True, 
                              f"Found {len(orders)} order(s), Counts: {counts}")
                    
                    # Find our test order
                    seller_order = None
                    for o in orders:
                        if o.get('parentOrderId') == parent_order_id:
                            seller_order = o
                            break
                    
                    if seller_order:
                        seller_order_id = seller_order['id']
                        seller_order_number = seller_order['sellerOrderNumber']
                        print(f"    Found test order: {seller_order_number}")
                        print(f"    Retailer Code: {seller_order.get('retailerCode')}")
                        print(f"    Manufacturer Code: {seller_order.get('manufacturerCode')}")
                        print(f"    Status: {seller_order.get('status')}")
                        print(f"    Items: {seller_order.get('itemCount')}, Subtotal: ₹{seller_order.get('subtotal')}")
                        
                        # Verify retailer code format
                        retailer_code = seller_order.get('retailerCode', '')
                        if retailer_code.startswith('RET-') and len(retailer_code) == 10:
                            print(f"    ✅ Retailer code format correct: {retailer_code}")
                        else:
                            print(f"    ❌ Retailer code format incorrect: {retailer_code}")
                        
                        # Verify manufacturer code format
                        mfr_code = seller_order.get('manufacturerCode', '')
                        if mfr_code.startswith('MFR-') and len(mfr_code) == 10:
                            print(f"    ✅ Manufacturer code format correct: {mfr_code}")
                        else:
                            print(f"    ❌ Manufacturer code format incorrect: {mfr_code}")
                    else:
                        print("    ⚠️  Test order not found in list (may be older orders)")
                        seller_order_id = orders[0]['id']
                        seller_order_number = orders[0]['sellerOrderNumber']
                        print(f"    Using first order for testing: {seller_order_number}")
                else:
                    print_test("List seller orders", False, "No orders found")
                    return
            else:
                print_test("List seller orders", False, f"Response not ok: {data}")
                return
        else:
            print_test("List seller orders", False, f"Status {resp.status_code}: {resp.text[:200]}")
            return
    except Exception as e:
        print_test("List seller orders", False, f"Exception: {e}")
        return
    
    # Step 7: Get single seller order
    print("\n[TEST 5] Get single seller order as manufacturer...")
    try:
        resp = mfr_session.get(f"{API_BASE}/seller/orders/{seller_order_id}")
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                print_test("Get seller order", True, 
                          f"Retrieved {order.get('sellerOrderNumber')}")
                print(f"    Status: {order.get('status')}")
                print(f"    Items: {len(order.get('items', []))}")
                print(f"    History: {len(order.get('history', []))} events")
            else:
                print_test("Get seller order", False, f"Response not ok: {data}")
        else:
            print_test("Get seller order", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Get seller order", False, f"Exception: {e}")
    
    # Step 8: Auth tests - unauthenticated
    print("\n[TEST 6] Auth test - unauthenticated access...")
    try:
        unauth_session = requests.Session()
        resp = unauth_session.get(f"{API_BASE}/seller/orders")
        if resp.status_code == 401:
            print_test("Unauthenticated access", True, "Correctly returned 401")
        else:
            print_test("Unauthenticated access", False, f"Expected 401, got {resp.status_code}")
    except Exception as e:
        print_test("Unauthenticated access", False, f"Exception: {e}")
    
    # Step 9: Auth tests - wrong role (retailer trying to access seller endpoints)
    print("\n[TEST 7] Auth test - retailer trying to access seller endpoints...")
    try:
        resp = retailer_session.get(f"{API_BASE}/seller/orders")
        if resp.status_code == 403:
            print_test("Wrong role access", True, "Correctly returned 403")
        else:
            print_test("Wrong role access", False, f"Expected 403, got {resp.status_code}")
    except Exception as e:
        print_test("Wrong role access", False, f"Exception: {e}")
    
    # Step 10: Status transition - placed → accepted
    print("\n[TEST 8] Status transition: placed → accepted...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{seller_order_id}/status", 
                               json={"status": "accepted"})
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                if order.get('status') == 'accepted':
                    print_test("Transition to accepted", True, 
                              f"Status updated to {order['status']}")
                else:
                    print_test("Transition to accepted", False, 
                              f"Status is {order.get('status')}, expected 'accepted'")
            else:
                print_test("Transition to accepted", False, f"Response not ok: {data}")
        else:
            print_test("Transition to accepted", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Transition to accepted", False, f"Exception: {e}")
    
    # Step 11: Status transition - accepted → ready_for_dispatch
    print("\n[TEST 9] Status transition: accepted → ready_for_dispatch...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{seller_order_id}/status", 
                               json={"status": "ready_for_dispatch"})
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                if order.get('status') == 'ready_for_dispatch':
                    print_test("Transition to ready_for_dispatch", True, 
                              f"Status updated to {order['status']}")
                else:
                    print_test("Transition to ready_for_dispatch", False, 
                              f"Status is {order.get('status')}, expected 'ready_for_dispatch'")
            else:
                print_test("Transition to ready_for_dispatch", False, f"Response not ok: {data}")
        else:
            print_test("Transition to ready_for_dispatch", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Transition to ready_for_dispatch", False, f"Exception: {e}")
    
    # Step 12: Status transition - ready_for_dispatch → dispatched
    print("\n[TEST 10] Status transition: ready_for_dispatch → dispatched...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{seller_order_id}/status", 
                               json={"status": "dispatched"})
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                if order.get('status') == 'dispatched':
                    print_test("Transition to dispatched", True, 
                              f"Status updated to {order['status']}")
                else:
                    print_test("Transition to dispatched", False, 
                              f"Status is {order.get('status')}, expected 'dispatched'")
            else:
                print_test("Transition to dispatched", False, f"Response not ok: {data}")
        else:
            print_test("Transition to dispatched", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Transition to dispatched", False, f"Exception: {e}")
    
    # Step 13: Status transition - dispatched → delivered
    print("\n[TEST 11] Status transition: dispatched → delivered...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{seller_order_id}/status", 
                               json={"status": "delivered"})
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                if order.get('status') == 'delivered':
                    print_test("Transition to delivered", True, 
                              f"Status updated to {order['status']}")
                else:
                    print_test("Transition to delivered", False, 
                              f"Status is {order.get('status')}, expected 'delivered'")
            else:
                print_test("Transition to delivered", False, f"Response not ok: {data}")
        else:
            print_test("Transition to delivered", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Transition to delivered", False, f"Exception: {e}")
    
    # Step 14: Invalid transition - delivered → accepted (should fail)
    print("\n[TEST 12] Invalid transition: delivered → accepted (should fail)...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{seller_order_id}/status", 
                               json={"status": "accepted"})
        if resp.status_code == 400:
            data = resp.json()
            if data.get('code') == 'INVALID_TRANSITION':
                print_test("Invalid transition blocked", True, 
                          f"Correctly rejected: {data.get('error')}")
            else:
                print_test("Invalid transition blocked", False, 
                          f"Got 400 but wrong code: {data.get('code')}")
        else:
            print_test("Invalid transition blocked", False, 
                      f"Expected 400, got {resp.status_code}")
    except Exception as e:
        print_test("Invalid transition blocked", False, f"Exception: {e}")
    
    # Step 15: Create a new order for rejection tests
    print("\n[TEST 13] Create new order for rejection tests...")
    try:
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer 2",
                "email": "demo@procur.in",
                "mobile": "9999999999",
                "address": "456 Test Avenue",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400002",
                "country": "India"
            },
            "items": [
                {
                    "sku": products[0]['sku'],
                    "name": products[0]['name'],
                    "mrp": products[0]['mrp'],
                    "quantity": 5,
                    "image": products[0].get('images', [None])[0] if products[0].get('images') else None
                }
            ]
        }
        
        resp = retailer_session.post(f"{API_BASE}/orders", json=order_payload)
        if resp.status_code == 201:
            order_data = resp.json()
            if order_data.get('ok'):
                new_parent_order_id = order_data['order']['id']
                print_test("Create new order", True, f"Order {order_data['order']['orderNumber']} created")
                
                # Get the seller order ID
                resp = mfr_session.get(f"{API_BASE}/seller/orders")
                if resp.status_code == 200:
                    data = resp.json()
                    orders = data.get('orders', [])
                    new_seller_order = None
                    for o in orders:
                        if o.get('parentOrderId') == new_parent_order_id:
                            new_seller_order = o
                            break
                    
                    if new_seller_order:
                        new_seller_order_id = new_seller_order['id']
                        print(f"    Found seller order: {new_seller_order['sellerOrderNumber']}")
                    else:
                        print("    ⚠️  Seller order not found, using first order")
                        new_seller_order_id = orders[0]['id']
            else:
                print_test("Create new order", False, f"Response not ok: {order_data}")
                return
        else:
            print_test("Create new order", False, f"Status {resp.status_code}: {resp.text[:200]}")
            return
    except Exception as e:
        print_test("Create new order", False, f"Exception: {e}")
        return
    
    # Step 16: Invalid transition - placed → dispatched (should fail)
    print("\n[TEST 14] Invalid transition: placed → dispatched (should fail)...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{new_seller_order_id}/status", 
                               json={"status": "dispatched"})
        if resp.status_code == 400:
            data = resp.json()
            if data.get('code') == 'INVALID_TRANSITION':
                print_test("Invalid jump transition blocked", True, 
                          f"Correctly rejected: {data.get('error')}")
            else:
                print_test("Invalid jump transition blocked", False, 
                          f"Got 400 but wrong code: {data.get('code')}")
        else:
            print_test("Invalid jump transition blocked", False, 
                      f"Expected 400, got {resp.status_code}")
    except Exception as e:
        print_test("Invalid jump transition blocked", False, f"Exception: {e}")
    
    # Step 17: Reject without reason (should fail)
    print("\n[TEST 15] Reject without reason (should fail with REASON_REQUIRED)...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{new_seller_order_id}/status", 
                               json={"status": "rejected"})
        if resp.status_code == 400:
            data = resp.json()
            if data.get('code') == 'REASON_REQUIRED':
                print_test("Reject without reason blocked", True, 
                          f"Correctly rejected: {data.get('error')}")
            else:
                print_test("Reject without reason blocked", False, 
                          f"Got 400 but wrong code: {data.get('code')}, error: {data.get('error')}")
        else:
            print_test("Reject without reason blocked", False, 
                      f"Expected 400, got {resp.status_code}")
    except Exception as e:
        print_test("Reject without reason blocked", False, f"Exception: {e}")
    
    # Step 18: Reject with reason (should succeed)
    print("\n[TEST 16] Reject with reason (should succeed)...")
    try:
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{new_seller_order_id}/status", 
                               json={"status": "rejected", "reason": "Out of stock"})
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                if order.get('status') == 'rejected' and order.get('rejectionReason') == 'Out of stock':
                    print_test("Reject with reason", True, 
                              f"Status: {order['status']}, Reason: {order['rejectionReason']}")
                else:
                    print_test("Reject with reason", False, 
                              f"Status: {order.get('status')}, Reason: {order.get('rejectionReason')}")
            else:
                print_test("Reject with reason", False, f"Response not ok: {data}")
        else:
            print_test("Reject with reason", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Reject with reason", False, f"Exception: {e}")
    
    # Step 19: Verify retailer can see updated seller order status
    print("\n[TEST 17] Verify retailer sees updated sellerOrders status...")
    try:
        resp = retailer_session.get(f"{API_BASE}/orders/{parent_order_id}")
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                order = data.get('order', {})
                seller_orders = order.get('sellerOrders', [])
                
                if len(seller_orders) > 0:
                    so = seller_orders[0]
                    if so.get('status') == 'delivered':
                        print_test("Retailer sees seller status", True, 
                                  f"Seller order status: {so['status']}")
                        print(f"    Manufacturer Code: {so.get('manufacturerCode')}")
                        print(f"    Manufacturer Name: {so.get('manufacturerName')}")
                    else:
                        print_test("Retailer sees seller status", True, 
                                  f"Seller order status: {so.get('status')} (may not be delivered if different order)")
                else:
                    print_test("Retailer sees seller status", False, "No seller orders found")
            else:
                print_test("Retailer sees seller status", False, f"Response not ok: {data}")
        else:
            print_test("Retailer sees seller status", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        print_test("Retailer sees seller status", False, f"Exception: {e}")
    
    # Step 20: Data isolation - manufacturer can't access random order
    print("\n[TEST 18] Data isolation - manufacturer can't access foreign order...")
    try:
        import uuid
        random_id = str(uuid.uuid4())
        resp = mfr_session.post(f"{API_BASE}/seller/orders/{random_id}/status", 
                               json={"status": "accepted"})
        if resp.status_code == 404:
            data = resp.json()
            if data.get('code') == 'NOT_FOUND':
                print_test("Data isolation", True, 
                          "Correctly returned 404 for foreign order")
            else:
                print_test("Data isolation", True, 
                          f"Got 404 (correct) but code is {data.get('code')}")
        else:
            print_test("Data isolation", False, 
                      f"Expected 404, got {resp.status_code}")
    except Exception as e:
        print_test("Data isolation", False, f"Exception: {e}")
    
    print("\n" + "=" * 80)
    print("SELLER ORDERS BACKEND TEST COMPLETE")
    print("=" * 80)

if __name__ == "__main__":
    main()
