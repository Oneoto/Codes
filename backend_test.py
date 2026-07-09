#!/usr/bin/env python3
"""
Backend Test Suite for Sprint 3.7 - Super Admin Order Management & Logistics Assignment
========================================================================================
Tests the new admin endpoints for seller-orders listing and logistics assignment.
"""

import requests
import json
import os
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

MANUFACTURER_EMAIL = "seller@procur.in"
MANUFACTURER_PASSWORD = "Seller@2026"

ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

# Global state
retailer_session = requests.Session()
manufacturer_session = requests.Session()
admin_session = requests.Session()

parent_order_id = None
sord_id = None
sord_number = None
test_product_sku = None

def log(msg):
    """Print timestamped log message"""
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}")

def test_retailer_login():
    """Test 1: Retailer login"""
    log("TEST 1: Retailer login")
    try:
        resp = retailer_session.post(
            f"{API_BASE}/auth/login",
            json={"email": RETAILER_EMAIL, "password": RETAILER_PASSWORD}
        )
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Login failed: {data}"
        log("✅ PASS: Retailer login successful")
        return True
    except Exception as e:
        log(f"❌ FAIL: Retailer login - {e}")
        return False

def test_manufacturer_login():
    """Test 2: Manufacturer login"""
    log("TEST 2: Manufacturer login")
    try:
        resp = manufacturer_session.post(
            f"{API_BASE}/auth/login",
            json={"email": MANUFACTURER_EMAIL, "password": MANUFACTURER_PASSWORD}
        )
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Login failed: {data}"
        log("✅ PASS: Manufacturer login successful")
        return True
    except Exception as e:
        log(f"❌ FAIL: Manufacturer login - {e}")
        return False

def test_admin_login():
    """Test 3: Admin login via /api/admin/auth/login"""
    log("TEST 3: Admin login")
    try:
        resp = admin_session.post(
            f"{API_BASE}/admin/auth/login",
            json={"username": ADMIN_USERNAME, "password": ADMIN_PASSWORD}
        )
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Admin login failed: {data}"
        log("✅ PASS: Admin login successful")
        return True
    except Exception as e:
        log(f"❌ FAIL: Admin login - {e}")
        return False

def test_get_manufacturer_product():
    """Test 4: Get a product from manufacturer's catalog"""
    global test_product_sku
    log("TEST 4: Get manufacturer product for order")
    try:
        # First get manufacturer's user ID
        resp = manufacturer_session.get(f"{API_BASE}/auth/me")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        me_data = resp.json()
        manufacturer_id = me_data.get('user', {}).get('id')
        log(f"   Manufacturer ID: {manufacturer_id}")
        
        # Get public products and find one from this manufacturer
        resp = retailer_session.get(f"{API_BASE}/products")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        products = data.get('products', [])
        
        # Find a product from seller@procur.in
        manufacturer_product = None
        for p in products:
            if p.get('manufacturer', {}).get('id') == manufacturer_id:
                manufacturer_product = p
                break
        
        assert manufacturer_product is not None, "No products found from seller@procur.in"
        test_product_sku = manufacturer_product['sku']
        log(f"   Found product: {manufacturer_product['name']} (SKU: {test_product_sku})")
        log("✅ PASS: Found manufacturer product")
        return manufacturer_product
    except Exception as e:
        log(f"❌ FAIL: Get manufacturer product - {e}")
        return None

def test_place_order(product):
    """Test 5: Retailer places order with manufacturer's product"""
    global parent_order_id
    log("TEST 5: Place order as retailer")
    try:
        # Get first image or use null
        image = None
        if product.get('images') and len(product['images']) > 0:
            image = product['images'][0]
        
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9876543210",
                "address": "123 Test Street, Building A",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [
                {
                    "sku": product['sku'],
                    "name": product['name'],
                    "mrp": product['mrp'],
                    "quantity": 5,
                    "image": image
                }
            ]
        }
        
        resp = retailer_session.post(f"{API_BASE}/orders", json=order_payload)
        assert resp.status_code == 201, f"Expected 201, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Order creation failed: {data}"
        
        order = data.get('order', {})
        parent_order_id = order.get('id')
        order_number = order.get('orderNumber')
        
        assert parent_order_id, "No order ID returned"
        log(f"   Order created: {order_number} (ID: {parent_order_id})")
        log("✅ PASS: Order placed successfully")
        return True
    except Exception as e:
        log(f"❌ FAIL: Place order - {e}")
        return False

def test_get_seller_order():
    """Test 6: Manufacturer gets their seller order"""
    global sord_id, sord_number
    log("TEST 6: Get seller order as manufacturer")
    try:
        resp = manufacturer_session.get(f"{API_BASE}/seller/orders")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to get seller orders: {data}"
        
        orders = data.get('orders', [])
        assert len(orders) > 0, "No seller orders found"
        
        # Find the order we just created
        seller_order = None
        for order in orders:
            if order.get('parentOrderId') == parent_order_id:
                seller_order = order
                break
        
        assert seller_order is not None, f"Seller order not found for parent {parent_order_id}"
        sord_id = seller_order.get('id')
        sord_number = seller_order.get('sellerOrderNumber')
        
        assert seller_order.get('status') == 'placed', f"Expected status 'placed', got {seller_order.get('status')}"
        log(f"   Seller order: {sord_number} (ID: {sord_id})")
        log(f"   Status: {seller_order.get('status')}")
        log("✅ PASS: Seller order retrieved")
        return True
    except Exception as e:
        log(f"❌ FAIL: Get seller order - {e}")
        return False

def test_accept_seller_order():
    """Test 7: Manufacturer accepts the seller order"""
    log("TEST 7: Accept seller order as manufacturer")
    try:
        resp = manufacturer_session.post(
            f"{API_BASE}/seller/orders/{sord_id}/status",
            json={"status": "accepted"}
        )
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to accept order: {data}"
        
        order = data.get('order', {})
        assert order.get('status') == 'accepted', f"Expected status 'accepted', got {order.get('status')}"
        log(f"   Order {sord_number} accepted")
        log("✅ PASS: Seller order accepted")
        return True
    except Exception as e:
        log(f"❌ FAIL: Accept seller order - {e}")
        return False

def test_admin_list_all_seller_orders():
    """Test 8: Admin lists all seller orders"""
    log("TEST 8: Admin lists all seller orders")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/seller-orders")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to list seller orders: {data}"
        
        orders = data.get('orders', [])
        counts = data.get('counts', {})
        
        assert counts.get('total', 0) >= 1, f"Expected at least 1 order, got {counts.get('total')}"
        log(f"   Total orders: {counts.get('total')}")
        log(f"   Counts: {counts}")
        
        # Verify our order is in the list
        found = any(o.get('id') == sord_id for o in orders)
        assert found, f"Our seller order {sord_id} not found in admin list"
        log("✅ PASS: Admin can list all seller orders")
        return True
    except Exception as e:
        log(f"❌ FAIL: Admin list all seller orders - {e}")
        return False

def test_admin_list_accepted_orders():
    """Test 9: Admin filters seller orders by status=accepted"""
    log("TEST 9: Admin filters by status=accepted")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/seller-orders?status=accepted")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to filter orders: {data}"
        
        orders = data.get('orders', [])
        # Verify our accepted order is present
        found = any(o.get('id') == sord_id for o in orders)
        assert found, f"Our accepted order {sord_id} not found in filtered list"
        
        # Verify all returned orders have status=accepted
        for order in orders:
            assert order.get('status') == 'accepted', f"Found order with status {order.get('status')} in accepted filter"
        
        log(f"   Found {len(orders)} accepted orders")
        log("✅ PASS: Admin can filter by status=accepted")
        return True
    except Exception as e:
        log(f"❌ FAIL: Admin filter by status - {e}")
        return False

def test_admin_search_orders():
    """Test 10: Admin searches orders by query"""
    log("TEST 10: Admin searches orders by query")
    try:
        # Search by first 8 chars of seller order number (SORD-YYMMDD-####)
        search_query = sord_number[:12] if sord_number else sord_id[:8]  # Use SORD-YYMMDD
        resp = admin_session.get(f"{API_BASE}/admin/seller-orders?q={search_query}")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to search orders: {data}"
        
        orders = data.get('orders', [])
        found = any(o.get('id') == sord_id for o in orders)
        assert found, f"Our order {sord_id} not found in search results for '{search_query}'"
        
        log(f"   Search query '{search_query}' found {len(orders)} orders")
        log("✅ PASS: Admin search works")
        return True
    except Exception as e:
        log(f"❌ FAIL: Admin search orders - {e}")
        return False

def test_admin_get_single_seller_order():
    """Test 11: Admin gets single seller order by ID"""
    log("TEST 11: Admin gets single seller order")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/seller-orders/{sord_id}")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to get order: {data}"
        
        order = data.get('order', {})
        assert order.get('id') == sord_id, f"Expected order ID {sord_id}, got {order.get('id')}"
        assert order.get('status') == 'accepted', f"Expected status 'accepted', got {order.get('status')}"
        
        log(f"   Retrieved order: {order.get('sellerOrderNumber')}")
        log("✅ PASS: Admin can get single seller order")
        return True
    except Exception as e:
        log(f"❌ FAIL: Admin get single seller order - {e}")
        return False

def test_retailer_403_on_admin_endpoint():
    """Test 12: Retailer gets 403 on admin seller-orders endpoint"""
    log("TEST 12: Retailer access to admin endpoint (expect 403)")
    try:
        resp = retailer_session.get(f"{API_BASE}/admin/seller-orders")
        assert resp.status_code == 403, f"Expected 403, got {resp.status_code}: {resp.text}"
        log("✅ PASS: Retailer correctly blocked with 403")
        return True
    except Exception as e:
        log(f"❌ FAIL: Retailer 403 check - {e}")
        return False

def test_manufacturer_403_on_admin_endpoint():
    """Test 13: Manufacturer gets 403 on admin seller-orders endpoint"""
    log("TEST 13: Manufacturer access to admin endpoint (expect 403)")
    try:
        resp = manufacturer_session.get(f"{API_BASE}/admin/seller-orders")
        assert resp.status_code == 403, f"Expected 403, got {resp.status_code}: {resp.text}"
        log("✅ PASS: Manufacturer correctly blocked with 403")
        return True
    except Exception as e:
        log(f"❌ FAIL: Manufacturer 403 check - {e}")
        return False

def test_assign_logistics_success():
    """Test 14: Admin assigns logistics to accepted order"""
    log("TEST 14: Admin assigns logistics (Delhivery)")
    try:
        resp = admin_session.post(
            f"{API_BASE}/admin/seller-orders/{sord_id}/assign-logistics",
            json={"courierName": "Delhivery"}
        )
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to assign logistics: {data}"
        
        order = data.get('order', {})
        emails = data.get('emails', {})
        
        # Verify status transition
        assert order.get('status') == 'ready_for_dispatch', f"Expected status 'ready_for_dispatch', got {order.get('status')}"
        
        # Verify logistics object
        logistics = order.get('logistics', {})
        assert logistics.get('courierName') == 'Delhivery', f"Expected courierName 'Delhivery', got {logistics.get('courierName')}"
        assert logistics.get('assignedAt'), "Missing assignedAt"
        assert logistics.get('assignedBy'), "Missing assignedBy"
        assert logistics.get('pickupDueBy'), "Missing pickupDueBy"
        assert logistics.get('shipEta'), "Missing shipEta"
        
        # Verify history entry
        history = order.get('history', [])
        assert len(history) > 0, "No history entries"
        last_event = history[-1]
        assert last_event.get('event') == 'logistics_assigned', f"Expected event 'logistics_assigned', got {last_event.get('event')}"
        assert last_event.get('courierName') == 'Delhivery', "Courier name not in history"
        
        # Verify emails object (best-effort, don't fail if email sending failed)
        log(f"   Status: {order.get('status')}")
        log(f"   Courier: {logistics.get('courierName')}")
        log(f"   Pickup due: {logistics.get('pickupDueBy')}")
        log(f"   Ship ETA: {logistics.get('shipEta')}")
        log(f"   Emails: retailer={emails.get('retailer', {}).get('ok')}, manufacturer={emails.get('manufacturer', {}).get('ok') if emails.get('manufacturer') else 'null'}")
        
        if emails.get('retailer') and not emails['retailer'].get('ok'):
            log(f"   ⚠️  Retailer email failed: {emails['retailer'].get('error')}")
        if emails.get('manufacturer') and not emails['manufacturer'].get('ok'):
            log(f"   ⚠️  Manufacturer email failed: {emails['manufacturer'].get('error')}")
        
        log("✅ PASS: Logistics assigned successfully")
        return True
    except Exception as e:
        log(f"❌ FAIL: Assign logistics - {e}")
        return False

def test_assign_logistics_already_dispatched():
    """Test 15: Admin tries to assign logistics again (expect 400 INVALID_STATUS)"""
    log("TEST 15: Assign logistics again (expect 400 INVALID_STATUS)")
    try:
        resp = admin_session.post(
            f"{API_BASE}/admin/seller-orders/{sord_id}/assign-logistics",
            json={"courierName": "BlueDart"}
        )
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('code') == 'INVALID_STATUS', f"Expected code INVALID_STATUS, got {data.get('code')}"
        log(f"   Error message: {data.get('error')}")
        log("✅ PASS: Correctly rejected with INVALID_STATUS")
        return True
    except Exception as e:
        log(f"❌ FAIL: Assign logistics already dispatched - {e}")
        return False

def test_assign_logistics_missing_courier():
    """Test 16: Admin assigns logistics with empty body (expect 400 VALIDATION)"""
    log("TEST 16: Assign logistics with empty body (expect 400 VALIDATION)")
    try:
        # Create a new order for this test
        # First, place a new order
        product = test_get_manufacturer_product()
        if not product:
            log("   ⚠️  Skipping test - couldn't get product")
            return False
        
        # Get first image or use null
        image = None
        if product.get('images') and len(product['images']) > 0:
            image = product['images'][0]
        
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer 2",
                "email": RETAILER_EMAIL,
                "mobile": "9876543211",
                "address": "456 Test Avenue",
                "city": "Delhi",
                "state": "Delhi",
                "pincode": "110001",
                "country": "India"
            },
            "items": [
                {
                    "sku": product['sku'],
                    "name": product['name'],
                    "mrp": product['mrp'],
                    "quantity": 5,
                    "image": image
                }
            ]
        }
        
        resp = retailer_session.post(f"{API_BASE}/orders", json=order_payload)
        assert resp.status_code == 201, f"Failed to create test order: {resp.status_code}"
        new_parent_id = resp.json().get('order', {}).get('id')
        
        # Get the seller order
        resp = manufacturer_session.get(f"{API_BASE}/seller/orders")
        orders = resp.json().get('orders', [])
        new_sord = None
        for o in orders:
            if o.get('parentOrderId') == new_parent_id:
                new_sord = o
                break
        
        assert new_sord, "Couldn't find new seller order"
        new_sord_id = new_sord['id']
        
        # Accept it
        resp = manufacturer_session.post(
            f"{API_BASE}/seller/orders/{new_sord_id}/status",
            json={"status": "accepted"}
        )
        assert resp.status_code == 200, "Failed to accept new order"
        
        # Now try to assign logistics with empty body
        resp = admin_session.post(
            f"{API_BASE}/admin/seller-orders/{new_sord_id}/assign-logistics",
            json={}
        )
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('code') == 'VALIDATION', f"Expected code VALIDATION, got {data.get('code')}"
        log(f"   Error message: {data.get('error')}")
        log("✅ PASS: Correctly rejected with VALIDATION")
        return True
    except Exception as e:
        log(f"❌ FAIL: Assign logistics missing courier - {e}")
        return False

def test_assign_logistics_not_found():
    """Test 17: Admin assigns logistics to non-existent order (expect 404)"""
    log("TEST 17: Assign logistics to non-existent order (expect 404)")
    try:
        fake_id = "00000000-0000-0000-0000-000000000000"
        resp = admin_session.post(
            f"{API_BASE}/admin/seller-orders/{fake_id}/assign-logistics",
            json={"courierName": "FedEx"}
        )
        # Could be 404 or 400 with NOT_FOUND code
        assert resp.status_code in [400, 404], f"Expected 400 or 404, got {resp.status_code}: {resp.text}"
        data = resp.json()
        if resp.status_code == 400:
            assert data.get('code') == 'NOT_FOUND', f"Expected code NOT_FOUND, got {data.get('code')}"
        log(f"   Status: {resp.status_code}, Error: {data.get('error')}")
        log("✅ PASS: Correctly rejected with NOT_FOUND")
        return True
    except Exception as e:
        log(f"❌ FAIL: Assign logistics not found - {e}")
        return False

def test_retailer_403_on_assign_logistics():
    """Test 18: Retailer tries to assign logistics (expect 403)"""
    log("TEST 18: Retailer tries to assign logistics (expect 403)")
    try:
        resp = retailer_session.post(
            f"{API_BASE}/admin/seller-orders/{sord_id}/assign-logistics",
            json={"courierName": "DHL"}
        )
        assert resp.status_code == 403, f"Expected 403, got {resp.status_code}: {resp.text}"
        log("✅ PASS: Retailer correctly blocked with 403")
        return True
    except Exception as e:
        log(f"❌ FAIL: Retailer 403 on assign logistics - {e}")
        return False

def test_manufacturer_403_on_assign_logistics():
    """Test 19: Manufacturer tries to assign logistics (expect 403)"""
    log("TEST 19: Manufacturer tries to assign logistics (expect 403)")
    try:
        resp = manufacturer_session.post(
            f"{API_BASE}/admin/seller-orders/{sord_id}/assign-logistics",
            json={"courierName": "DHL"}
        )
        assert resp.status_code == 403, f"Expected 403, got {resp.status_code}: {resp.text}"
        log("✅ PASS: Manufacturer correctly blocked with 403")
        return True
    except Exception as e:
        log(f"❌ FAIL: Manufacturer 403 on assign logistics - {e}")
        return False

def test_regression_admin_orders():
    """Test 20: Regression - GET /api/admin/orders (parent orders)"""
    log("TEST 20: Regression - Admin lists parent orders")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/orders")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to list parent orders: {data}"
        assert 'orders' in data, "Missing 'orders' field"
        log(f"   Found {len(data.get('orders', []))} parent orders")
        log("✅ PASS: Admin parent orders endpoint working")
        return True
    except Exception as e:
        log(f"❌ FAIL: Regression admin orders - {e}")
        return False

def test_regression_admin_dashboard():
    """Test 21: Regression - GET /api/admin/dashboard"""
    log("TEST 21: Regression - Admin dashboard")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/dashboard")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to get dashboard: {data}"
        assert 'stats' in data, "Missing 'stats' field"
        log("✅ PASS: Admin dashboard endpoint working")
        return True
    except Exception as e:
        log(f"❌ FAIL: Regression admin dashboard - {e}")
        return False

def test_regression_seller_orders_updated():
    """Test 22: Regression - Manufacturer sees updated status"""
    log("TEST 22: Regression - Manufacturer sees updated seller order")
    try:
        resp = manufacturer_session.get(f"{API_BASE}/seller/orders")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        data = resp.json()
        assert data.get('ok') is True, f"Failed to get seller orders: {data}"
        
        orders = data.get('orders', [])
        our_order = None
        for o in orders:
            if o.get('id') == sord_id:
                our_order = o
                break
        
        assert our_order is not None, f"Our order {sord_id} not found"
        assert our_order.get('status') == 'ready_for_dispatch', f"Expected status 'ready_for_dispatch', got {our_order.get('status')}"
        
        logistics = our_order.get('logistics', {})
        assert logistics.get('courierName') == 'Delhivery', f"Expected courierName 'Delhivery', got {logistics.get('courierName')}"
        
        log(f"   Order status: {our_order.get('status')}")
        log(f"   Courier: {logistics.get('courierName')}")
        log("✅ PASS: Manufacturer sees updated status and logistics")
        return True
    except Exception as e:
        log(f"❌ FAIL: Regression seller orders - {e}")
        return False

def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("Sprint 3.7 - Super Admin Order Management & Logistics Assignment")
    print("Backend Test Suite")
    print("="*80 + "\n")
    
    results = []
    passed = 0
    failed = 0
    
    # Phase 1: Login
    for name, test_func in [
        ("Retailer Login", test_retailer_login),
        ("Manufacturer Login", test_manufacturer_login),
        ("Admin Login", test_admin_login),
    ]:
        try:
            result = test_func()
            results.append((name, result))
            if result:
                passed += 1
            else:
                failed += 1
        except Exception as e:
            log(f"❌ EXCEPTION in {name}: {e}")
            results.append((name, False))
            failed += 1
        print()
    
    # Phase 2: Setup order
    product = test_get_manufacturer_product()
    results.append(("Get Manufacturer Product", product is not None))
    if product:
        passed += 1
    else:
        failed += 1
    print()
    
    if product:
        result = test_place_order(product)
        results.append(("Place Order", result))
        if result:
            passed += 1
        else:
            failed += 1
        print()
        
        result = test_get_seller_order()
        results.append(("Get Seller Order", result))
        if result:
            passed += 1
        else:
            failed += 1
        print()
        
        result = test_accept_seller_order()
        results.append(("Accept Seller Order", result))
        if result:
            passed += 1
        else:
            failed += 1
        print()
    else:
        results.append(("Place Order", False))
        results.append(("Get Seller Order", False))
        results.append(("Accept Seller Order", False))
        failed += 3
    
    # Phase 3: Admin listing and logistics
    for name, test_func in [
        ("Admin List All Seller Orders", test_admin_list_all_seller_orders),
        ("Admin Filter by Status", test_admin_list_accepted_orders),
        ("Admin Search Orders", test_admin_search_orders),
        ("Admin Get Single Order", test_admin_get_single_seller_order),
        ("Retailer 403 on Admin Endpoint", test_retailer_403_on_admin_endpoint),
        ("Manufacturer 403 on Admin Endpoint", test_manufacturer_403_on_admin_endpoint),
        ("Assign Logistics Success", test_assign_logistics_success),
        ("Assign Logistics Already Dispatched", test_assign_logistics_already_dispatched),
        ("Assign Logistics Missing Courier", test_assign_logistics_missing_courier),
        ("Assign Logistics Not Found", test_assign_logistics_not_found),
        ("Retailer 403 on Assign Logistics", test_retailer_403_on_assign_logistics),
        ("Manufacturer 403 on Assign Logistics", test_manufacturer_403_on_assign_logistics),
        ("Regression: Admin Orders", test_regression_admin_orders),
        ("Regression: Admin Dashboard", test_regression_admin_dashboard),
        ("Regression: Seller Orders Updated", test_regression_seller_orders_updated),
    ]:
        try:
            result = test_func()
            results.append((name, result))
            if result:
                passed += 1
            else:
                failed += 1
        except Exception as e:
            log(f"❌ EXCEPTION in {name}: {e}")
            results.append((name, False))
            failed += 1
        print()
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    print(f"Total: {len(results)} | Passed: {passed} | Failed: {failed}")
    print()
    
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {name}")
    
    print("\n" + "="*80 + "\n")
    
    return failed == 0

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
