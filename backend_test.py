#!/usr/bin/env python3
"""
Backend Test Suite - Admin Logistics Feature
Tests the new admin logistics endpoints for dispatching and delivering seller orders.
"""
import requests
import json
import io
from PIL import Image

# Base URL from environment
BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

MANUFACTURER_EMAIL = "seller@procur.in"
MANUFACTURER_PASSWORD = "Seller@2026"

ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

# Global variables to store test data
PARENT_ORDER_ID = None
SELLER_ORDER_ID = None
SELLER_ORDER_ID_2 = None  # For invalid transition tests
PRODUCT_SKU = None

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")

def login_retailer():
    """Login as retailer and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{BASE_URL}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if resp.status_code == 200:
            print_test("Login as retailer", True, f"Status: {resp.status_code}")
            return session
        else:
            print_test("Login as retailer", False, f"Status: {resp.status_code}, Body: {resp.text}")
            return None
    except Exception as e:
        print_test("Login as retailer", False, f"Exception: {str(e)}")
        return None

def login_manufacturer():
    """Login as manufacturer and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{BASE_URL}/auth/login", json={
            "email": MANUFACTURER_EMAIL,
            "password": MANUFACTURER_PASSWORD
        })
        if resp.status_code == 200:
            print_test("Login as manufacturer", True, f"Status: {resp.status_code}")
            return session
        else:
            print_test("Login as manufacturer", False, f"Status: {resp.status_code}, Body: {resp.text}")
            return None
    except Exception as e:
        print_test("Login as manufacturer", False, f"Exception: {str(e)}")
        return None

def login_admin():
    """Login as admin and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{BASE_URL}/admin/auth/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        if resp.status_code == 200:
            print_test("Login as admin", True, f"Status: {resp.status_code}")
            return session
        else:
            print_test("Login as admin", False, f"Status: {resp.status_code}, Body: {resp.text}")
            return None
    except Exception as e:
        print_test("Login as admin", False, f"Exception: {str(e)}")
        return None

def setup_test_order(mfr_session, retailer_session):
    """Setup: Get products and place an order"""
    global PARENT_ORDER_ID, SELLER_ORDER_ID, PRODUCT_SKU
    
    print("\n=== SETUP: Creating Test Order ===")
    
    # 1. Get manufacturer's products
    try:
        resp = mfr_session.get(f"{BASE_URL}/products/mine")
        if resp.status_code == 200:
            data = resp.json()
            products = data.get('products', [])
            if len(products) == 0:
                print_test("Get manufacturer products", False, "No products found. Please create products first.")
                return False
            
            product = products[0]
            PRODUCT_SKU = product['sku'] or product['id']
            print_test("Get manufacturer products", True, f"Found product: {product['name']} (SKU: {PRODUCT_SKU})")
        else:
            print_test("Get manufacturer products", False, f"Status: {resp.status_code}")
            return False
    except Exception as e:
        print_test("Get manufacturer products", False, f"Exception: {str(e)}")
        return False
    
    # 2. Place order as retailer
    try:
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": PRODUCT_SKU,
                "name": product['name'],
                "mrp": product.get('retailerPrice', product.get('mrp', 500)),
                "quantity": 5,
                "image": product.get('images', [None])[0] if product.get('images') else None
            }]
        }
        
        resp = retailer_session.post(f"{BASE_URL}/orders", json=order_payload)
        if resp.status_code == 201:
            data = resp.json()
            order = data.get('order', {})
            PARENT_ORDER_ID = order.get('id')
            
            # Fetch the order to get sellerOrders (they're not in POST response)
            resp = retailer_session.get(f"{BASE_URL}/orders/{PARENT_ORDER_ID}")
            if resp.status_code == 200:
                data = resp.json()
                order = data.get('order', {})
                seller_orders = order.get('sellerOrders', [])
                if len(seller_orders) > 0:
                    SELLER_ORDER_ID = seller_orders[0].get('id')
                    print_test("Place order as retailer", True, 
                              f"Order: {order.get('orderNumber')}, Seller Order: {seller_orders[0].get('sellerOrderNumber')}")
                else:
                    print_test("Place order as retailer", False, "No seller orders created")
                    return False
            else:
                print_test("Place order as retailer", False, f"Failed to fetch order: {resp.status_code}")
                return False
        else:
            print_test("Place order as retailer", False, f"Status: {resp.status_code}, Body: {resp.text}")
            return False
    except Exception as e:
        print_test("Place order as retailer", False, f"Exception: {str(e)}")
        return False
    
    # 3. Progress order to ready_for_dispatch
    try:
        # Accept
        resp = mfr_session.post(f"{BASE_URL}/seller/orders/{SELLER_ORDER_ID}/status", 
                               json={"status": "accepted"})
        if resp.status_code == 200:
            print_test("Accept order (manufacturer)", True, f"Status: accepted")
        else:
            print_test("Accept order (manufacturer)", False, f"Status: {resp.status_code}")
            return False
        
        # Mark ready for dispatch
        resp = mfr_session.post(f"{BASE_URL}/seller/orders/{SELLER_ORDER_ID}/status", 
                               json={"status": "ready_for_dispatch"})
        if resp.status_code == 200:
            print_test("Mark ready for dispatch (manufacturer)", True, f"Status: ready_for_dispatch")
        else:
            print_test("Mark ready for dispatch (manufacturer)", False, f"Status: {resp.status_code}")
            return False
    except Exception as e:
        print_test("Progress order", False, f"Exception: {str(e)}")
        return False
    
    return True

def test_seller_cannot_dispatch(mfr_session):
    """Test 1: Seller cannot dispatch"""
    print("\n=== TEST 1: Seller Cannot Dispatch ===")
    
    try:
        resp = mfr_session.post(f"{BASE_URL}/seller/orders/{SELLER_ORDER_ID}/status", 
                               json={"status": "dispatched"})
        
        # Accept either 400 or 403 with FORBIDDEN_STATUS code
        if resp.status_code in [400, 403]:
            data = resp.json()
            code = data.get('code', '')
            if code in ['FORBIDDEN_STATUS', 'INVALID_TRANSITION']:
                print_test("Seller cannot dispatch", True, 
                          f"Correctly rejected with {resp.status_code} {code}")
                return True
            else:
                print_test("Seller cannot dispatch", False, 
                          f"Got {resp.status_code} but wrong code: {code}")
                return False
        else:
            print_test("Seller cannot dispatch", False, 
                      f"Expected 400/403, got {resp.status_code}")
            return False
    except Exception as e:
        print_test("Seller cannot dispatch", False, f"Exception: {str(e)}")
        return False

def test_admin_list_auth(admin_session, mfr_session, retailer_session):
    """Test 2: Admin list endpoint authentication"""
    print("\n=== TEST 2: Admin List Authentication ===")
    
    results = []
    
    # Test 2a: Unauthenticated
    try:
        resp = requests.get(f"{BASE_URL}/admin/seller-orders")
        passed = resp.status_code == 401
        print_test("GET /admin/seller-orders (unauthenticated)", passed, 
                  f"Status: {resp.status_code} (expected 401)")
        results.append(passed)
    except Exception as e:
        print_test("GET /admin/seller-orders (unauthenticated)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 2b: As manufacturer
    try:
        resp = mfr_session.get(f"{BASE_URL}/admin/seller-orders")
        passed = resp.status_code == 403
        print_test("GET /admin/seller-orders (manufacturer)", passed, 
                  f"Status: {resp.status_code} (expected 403)")
        results.append(passed)
    except Exception as e:
        print_test("GET /admin/seller-orders (manufacturer)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 2c: As retailer
    try:
        resp = retailer_session.get(f"{BASE_URL}/admin/seller-orders")
        passed = resp.status_code == 403
        print_test("GET /admin/seller-orders (retailer)", passed, 
                  f"Status: {resp.status_code} (expected 403)")
        results.append(passed)
    except Exception as e:
        print_test("GET /admin/seller-orders (retailer)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 2d: As admin with status filter
    try:
        resp = admin_session.get(f"{BASE_URL}/admin/seller-orders?status=ready_for_dispatch")
        if resp.status_code == 200:
            data = resp.json()
            orders = data.get('orders', [])
            counts = data.get('counts', {})
            
            # Check if our order appears
            found = any(o.get('id') == SELLER_ORDER_ID for o in orders)
            
            print_test("GET /admin/seller-orders?status=ready_for_dispatch (admin)", True, 
                      f"Found {len(orders)} orders, counts: {counts}, Our order found: {found}")
            results.append(True)
        else:
            print_test("GET /admin/seller-orders (admin)", False, 
                      f"Status: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("GET /admin/seller-orders (admin)", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_admin_get_single(admin_session):
    """Test 3: Get single seller order"""
    print("\n=== TEST 3: Get Single Seller Order ===")
    
    results = []
    
    # Test 3a: Get existing order
    try:
        resp = admin_session.get(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}")
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            logistics = order.get('logistics')
            
            print_test("GET /admin/seller-orders/{id} (existing)", True, 
                      f"Order: {order.get('sellerOrderNumber')}, logistics: {logistics}")
            results.append(True)
        else:
            print_test("GET /admin/seller-orders/{id} (existing)", False, 
                      f"Status: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("GET /admin/seller-orders/{id} (existing)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 3b: Get non-existent order
    try:
        resp = admin_session.get(f"{BASE_URL}/admin/seller-orders/unknown-id-12345")
        passed = resp.status_code == 404
        print_test("GET /admin/seller-orders/{unknown} (not found)", passed, 
                  f"Status: {resp.status_code} (expected 404)")
        results.append(passed)
    except Exception as e:
        print_test("GET /admin/seller-orders/{unknown}", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_dispatch_validation(admin_session, mfr_session, retailer_session):
    """Test 4: Dispatch validation"""
    print("\n=== TEST 4: Dispatch Validation ===")
    
    results = []
    
    # Test 4a: As manufacturer
    try:
        resp = mfr_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                               json={"provider": "Delhivery", "trackingNumber": "ABC123"})
        passed = resp.status_code == 403
        print_test("POST dispatch (manufacturer)", passed, 
                  f"Status: {resp.status_code} (expected 403)")
        results.append(passed)
    except Exception as e:
        print_test("POST dispatch (manufacturer)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 4b: As retailer
    try:
        resp = retailer_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                                    json={"provider": "Delhivery", "trackingNumber": "ABC123"})
        passed = resp.status_code == 403
        print_test("POST dispatch (retailer)", passed, 
                  f"Status: {resp.status_code} (expected 403)")
        results.append(passed)
    except Exception as e:
        print_test("POST dispatch (retailer)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 4c: Unauthenticated
    try:
        resp = requests.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                            json={"provider": "Delhivery", "trackingNumber": "ABC123"})
        passed = resp.status_code == 401
        print_test("POST dispatch (unauthenticated)", passed, 
                  f"Status: {resp.status_code} (expected 401)")
        results.append(passed)
    except Exception as e:
        print_test("POST dispatch (unauthenticated)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 4d: Empty body
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                                 json={})
        passed = resp.status_code == 400 and resp.json().get('code') == 'VALIDATION'
        print_test("POST dispatch (empty body)", passed, 
                  f"Status: {resp.status_code}, Code: {resp.json().get('code')} (expected 400 VALIDATION)")
        results.append(passed)
    except Exception as e:
        print_test("POST dispatch (empty body)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 4e: Missing trackingNumber
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                                 json={"provider": "Delhivery"})
        passed = resp.status_code == 400 and resp.json().get('code') == 'VALIDATION'
        print_test("POST dispatch (missing trackingNumber)", passed, 
                  f"Status: {resp.status_code}, Code: {resp.json().get('code')} (expected 400 VALIDATION)")
        results.append(passed)
    except Exception as e:
        print_test("POST dispatch (missing trackingNumber)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 4f: Empty strings
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                                 json={"provider": "", "trackingNumber": "   "})
        passed = resp.status_code == 400 and resp.json().get('code') == 'VALIDATION'
        print_test("POST dispatch (empty strings)", passed, 
                  f"Status: {resp.status_code}, Code: {resp.json().get('code')} (expected 400 VALIDATION)")
        results.append(passed)
    except Exception as e:
        print_test("POST dispatch (empty strings)", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_dispatch_invalid_transition(admin_session, retailer_session, mfr_session):
    """Test 5: Dispatch invalid transition"""
    print("\n=== TEST 5: Dispatch Invalid Transition ===")
    
    global SELLER_ORDER_ID_2
    
    # Create a new order that's still in 'placed' status
    try:
        # Get product
        resp = mfr_session.get(f"{BASE_URL}/products/mine")
        products = resp.json().get('products', [])
        if len(products) == 0:
            print_test("Create second order for invalid transition test", False, "No products")
            return False
        
        product = products[0]
        sku = product['sku'] or product['id']
        
        # Place order
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": sku,
                "name": product['name'],
                "mrp": product.get('retailerPrice', product.get('mrp', 500)),
                "quantity": 5,
                "image": product.get('images', [None])[0] if product.get('images') else None
            }]
        }
        
        resp = retailer_session.post(f"{BASE_URL}/orders", json=order_payload)
        if resp.status_code == 201:
            data = resp.json()
            parent_order_id = data.get('order', {}).get('id')
            
            # Fetch the order to get sellerOrders
            resp = retailer_session.get(f"{BASE_URL}/orders/{parent_order_id}")
            if resp.status_code == 200:
                data = resp.json()
                seller_orders = data.get('order', {}).get('sellerOrders', [])
                if len(seller_orders) > 0:
                    SELLER_ORDER_ID_2 = seller_orders[0].get('id')
                    print_test("Create second order", True, f"Seller Order ID: {SELLER_ORDER_ID_2}")
                else:
                    print_test("Create second order", False, "No seller orders")
                    return False
            else:
                print_test("Create second order", False, f"Failed to fetch order: {resp.status_code}")
                return False
        else:
            print_test("Create second order", False, f"Status: {resp.status_code}")
            return False
    except Exception as e:
        print_test("Create second order", False, f"Exception: {str(e)}")
        return False
    
    # Try to dispatch an order that's still 'placed'
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID_2}/dispatch", 
                                 json={"provider": "Delhivery", "trackingNumber": "ABC12345"})
        
        if resp.status_code == 400:
            data = resp.json()
            code = data.get('code', '')
            if code == 'INVALID_TRANSITION':
                print_test("Dispatch order in 'placed' status", True, 
                          f"Correctly rejected with 400 INVALID_TRANSITION")
                return True
            else:
                print_test("Dispatch order in 'placed' status", False, 
                          f"Got 400 but wrong code: {code}")
                return False
        else:
            print_test("Dispatch order in 'placed' status", False, 
                      f"Expected 400, got {resp.status_code}")
            return False
    except Exception as e:
        print_test("Dispatch order in 'placed' status", False, f"Exception: {str(e)}")
        return False

def test_dispatch_happy_path(admin_session, mfr_session, retailer_session):
    """Test 6: Dispatch happy path"""
    print("\n=== TEST 6: Dispatch Happy Path ===")
    
    results = []
    
    # Dispatch the order
    try:
        dispatch_payload = {
            "provider": "Delhivery",
            "trackingNumber": "DLV1234567890",
            "docUrl": "https://example.com/label.pdf",
            "docName": "label.pdf",
            "notes": "Handle with care"
        }
        
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                                 json=dispatch_payload)
        
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            logistics = order.get('logistics', {})
            history = order.get('history', [])
            
            # Verify status
            status_ok = order.get('status') == 'dispatched'
            
            # Verify logistics object
            logistics_ok = (
                logistics.get('provider') == 'Delhivery' and
                logistics.get('trackingNumber') == 'DLV1234567890' and
                logistics.get('docUrl') == 'https://example.com/label.pdf' and
                logistics.get('docName') == 'label.pdf' and
                logistics.get('notes') == 'Handle with care' and
                logistics.get('assignedBy') is not None and
                logistics.get('assignedName') is not None and
                logistics.get('assignedAt') is not None
            )
            
            # Verify history
            dispatched_event = next((h for h in history if h.get('event') == 'dispatched'), None)
            history_ok = dispatched_event is not None
            
            all_ok = status_ok and logistics_ok and history_ok
            
            print_test("Dispatch order (happy path)", all_ok, 
                      f"Status: {order.get('status')}, Logistics: {logistics_ok}, History: {history_ok}")
            results.append(all_ok)
        else:
            print_test("Dispatch order (happy path)", False, 
                      f"Status: {resp.status_code}, Body: {resp.text}")
            results.append(False)
    except Exception as e:
        print_test("Dispatch order (happy path)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Verify persistence
    try:
        resp = admin_session.get(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}")
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            logistics = order.get('logistics', {})
            
            persisted_ok = (
                order.get('status') == 'dispatched' and
                logistics.get('provider') == 'Delhivery' and
                logistics.get('trackingNumber') == 'DLV1234567890'
            )
            
            print_test("Verify dispatch persisted", persisted_ok, 
                      f"Status: {order.get('status')}, Provider: {logistics.get('provider')}")
            results.append(persisted_ok)
        else:
            print_test("Verify dispatch persisted", False, f"Status: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Verify dispatch persisted", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Verify manufacturer can see logistics
    try:
        resp = mfr_session.get(f"{BASE_URL}/seller/orders/{SELLER_ORDER_ID}")
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            logistics = order.get('logistics', {})
            
            visible_ok = (
                order.get('status') == 'dispatched' and
                logistics.get('provider') == 'Delhivery' and
                logistics.get('trackingNumber') == 'DLV1234567890'
            )
            
            print_test("Manufacturer sees logistics", visible_ok, 
                      f"Status: {order.get('status')}, Logistics visible: {logistics is not None}")
            results.append(visible_ok)
        else:
            print_test("Manufacturer sees logistics", False, f"Status: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Manufacturer sees logistics", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Verify retailer sees updated status
    try:
        resp = retailer_session.get(f"{BASE_URL}/orders/{PARENT_ORDER_ID}")
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            seller_orders = order.get('sellerOrders', [])
            
            if len(seller_orders) > 0:
                seller_order = seller_orders[0]
                status_ok = seller_order.get('status') == 'dispatched'
                
                print_test("Retailer sees dispatched status", status_ok, 
                          f"Seller order status: {seller_order.get('status')}")
                results.append(status_ok)
            else:
                print_test("Retailer sees dispatched status", False, "No seller orders")
                results.append(False)
        else:
            print_test("Retailer sees dispatched status", False, f"Status: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Retailer sees dispatched status", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_double_dispatch_guard(admin_session):
    """Test 7: Double dispatch guard"""
    print("\n=== TEST 7: Double Dispatch Guard ===")
    
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/dispatch", 
                                 json={"provider": "Delhivery", "trackingNumber": "DLV1234567890"})
        
        if resp.status_code == 400:
            data = resp.json()
            code = data.get('code', '')
            if code == 'INVALID_TRANSITION':
                print_test("Double dispatch guard", True, 
                          f"Correctly rejected with 400 INVALID_TRANSITION")
                return True
            else:
                print_test("Double dispatch guard", False, 
                          f"Got 400 but wrong code: {code}")
                return False
        else:
            print_test("Double dispatch guard", False, 
                      f"Expected 400, got {resp.status_code}")
            return False
    except Exception as e:
        print_test("Double dispatch guard", False, f"Exception: {str(e)}")
        return False

def test_deliver_happy_path(admin_session):
    """Test 8: Deliver happy path"""
    print("\n=== TEST 8: Deliver Happy Path ===")
    
    results = []
    
    # Deliver the order
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/deliver")
        
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            history = order.get('history', [])
            
            # Verify status and deliveredAt
            status_ok = order.get('status') == 'delivered'
            delivered_at_ok = order.get('deliveredAt') is not None
            
            # Verify history
            delivered_event = next((h for h in history if h.get('event') == 'delivered'), None)
            history_ok = delivered_event is not None
            
            all_ok = status_ok and delivered_at_ok and history_ok
            
            print_test("Deliver order (happy path)", all_ok, 
                      f"Status: {order.get('status')}, DeliveredAt: {delivered_at_ok}, History: {history_ok}")
            results.append(all_ok)
        else:
            print_test("Deliver order (happy path)", False, 
                      f"Status: {resp.status_code}, Body: {resp.text}")
            results.append(False)
    except Exception as e:
        print_test("Deliver order (happy path)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Verify persistence
    try:
        resp = admin_session.get(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}")
        if resp.status_code == 200:
            data = resp.json()
            order = data.get('order', {})
            
            persisted_ok = (
                order.get('status') == 'delivered' and
                order.get('deliveredAt') is not None
            )
            
            print_test("Verify deliver persisted", persisted_ok, 
                      f"Status: {order.get('status')}, DeliveredAt: {order.get('deliveredAt') is not None}")
            results.append(persisted_ok)
        else:
            print_test("Verify deliver persisted", False, f"Status: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Verify deliver persisted", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def test_deliver_invalid_transitions(admin_session):
    """Test 9: Deliver invalid transitions"""
    print("\n=== TEST 9: Deliver Invalid Transitions ===")
    
    results = []
    
    # Test 9a: Double deliver (already delivered)
    try:
        resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID}/deliver")
        
        if resp.status_code == 400:
            data = resp.json()
            code = data.get('code', '')
            if code == 'INVALID_TRANSITION':
                print_test("Deliver already delivered order", True, 
                          f"Correctly rejected with 400 INVALID_TRANSITION")
                results.append(True)
            else:
                print_test("Deliver already delivered order", False, 
                          f"Got 400 but wrong code: {code}")
                results.append(False)
        else:
            print_test("Deliver already delivered order", False, 
                      f"Expected 400, got {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Deliver already delivered order", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 9b: Deliver order still in 'placed' status
    if SELLER_ORDER_ID_2:
        try:
            resp = admin_session.post(f"{BASE_URL}/admin/seller-orders/{SELLER_ORDER_ID_2}/deliver")
            
            if resp.status_code == 400:
                data = resp.json()
                code = data.get('code', '')
                if code == 'INVALID_TRANSITION':
                    print_test("Deliver order in 'placed' status", True, 
                              f"Correctly rejected with 400 INVALID_TRANSITION")
                    results.append(True)
                else:
                    print_test("Deliver order in 'placed' status", False, 
                              f"Got 400 but wrong code: {code}")
                    results.append(False)
            else:
                print_test("Deliver order in 'placed' status", False, 
                          f"Expected 400, got {resp.status_code}")
                results.append(False)
        except Exception as e:
            print_test("Deliver order in 'placed' status", False, f"Exception: {str(e)}")
            results.append(False)
    
    return all(results)

def test_upload_endpoint_auth(admin_session, retailer_session):
    """Test 10: Upload endpoint authentication"""
    print("\n=== TEST 10: Upload Endpoint Authentication ===")
    
    results = []
    
    # Create a 1x1 PNG image
    img = Image.new('RGB', (1, 1), color='red')
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='PNG')
    img_bytes.seek(0)
    
    # Test 10a: As retailer (should be 403)
    try:
        files = {'files': ('test.png', img_bytes, 'image/png')}
        data = {'kind': 'logistics'}
        
        resp = retailer_session.post(f"{BASE_URL}/uploads", files=files, data=data)
        
        if resp.status_code == 403:
            response_data = resp.json()
            error = response_data.get('error', '')
            if 'admin' in error.lower():
                print_test("Upload logistics doc (retailer)", True, 
                          f"Correctly rejected with 403: {error}")
                results.append(True)
            else:
                print_test("Upload logistics doc (retailer)", False, 
                          f"Got 403 but wrong error: {error}")
                results.append(False)
        else:
            print_test("Upload logistics doc (retailer)", False, 
                      f"Expected 403, got {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_test("Upload logistics doc (retailer)", False, f"Exception: {str(e)}")
        results.append(False)
    
    # Test 10b: As admin (should succeed)
    try:
        img_bytes.seek(0)  # Reset buffer
        files = {'files': ('test.png', img_bytes, 'image/png')}
        data = {'kind': 'logistics'}
        
        resp = admin_session.post(f"{BASE_URL}/uploads", files=files, data=data)
        
        if resp.status_code == 201:
            response_data = resp.json()
            uploaded_files = response_data.get('files', [])
            
            if len(uploaded_files) > 0:
                file_info = uploaded_files[0]
                url = file_info.get('url')
                content_type = file_info.get('contentType')
                
                # URL can be relative (/api/uploads/...) or absolute (https://...)
                url_ok = url is not None and (url.startswith('http') or url.startswith('/api/uploads'))
                content_type_ok = content_type == 'image/png'
                
                all_ok = url_ok and content_type_ok
                
                print_test("Upload logistics doc (admin)", all_ok, 
                          f"URL: {url[:50]}..., ContentType: {content_type}")
                results.append(all_ok)
                
                # Store URL for potential use in dispatch
                if all_ok:
                    print(f"   Uploaded URL: {url}")
            else:
                print_test("Upload logistics doc (admin)", False, "No files in response")
                results.append(False)
        else:
            print_test("Upload logistics doc (admin)", False, 
                      f"Status: {resp.status_code}, Body: {resp.text}")
            results.append(False)
    except Exception as e:
        print_test("Upload logistics doc (admin)", False, f"Exception: {str(e)}")
        results.append(False)
    
    return all(results)

def main():
    """Main test runner"""
    print("=" * 80)
    print("ADMIN LOGISTICS BACKEND TEST SUITE")
    print("=" * 80)
    
    # Login all users
    print("\n=== LOGIN ===")
    retailer_session = login_retailer()
    mfr_session = login_manufacturer()
    admin_session = login_admin()
    
    if not all([retailer_session, mfr_session, admin_session]):
        print("\n❌ FAILED: Could not login all users")
        return
    
    # Setup test order
    if not setup_test_order(mfr_session, retailer_session):
        print("\n❌ FAILED: Could not setup test order")
        return
    
    # Run tests
    test_results = []
    
    test_results.append(("Seller Cannot Dispatch", test_seller_cannot_dispatch(mfr_session)))
    test_results.append(("Admin List Auth", test_admin_list_auth(admin_session, mfr_session, retailer_session)))
    test_results.append(("Admin Get Single", test_admin_get_single(admin_session)))
    test_results.append(("Dispatch Validation", test_dispatch_validation(admin_session, mfr_session, retailer_session)))
    test_results.append(("Dispatch Invalid Transition", test_dispatch_invalid_transition(admin_session, retailer_session, mfr_session)))
    test_results.append(("Dispatch Happy Path", test_dispatch_happy_path(admin_session, mfr_session, retailer_session)))
    test_results.append(("Double Dispatch Guard", test_double_dispatch_guard(admin_session)))
    test_results.append(("Deliver Happy Path", test_deliver_happy_path(admin_session)))
    test_results.append(("Deliver Invalid Transitions", test_deliver_invalid_transitions(admin_session)))
    test_results.append(("Upload Endpoint Auth", test_upload_endpoint_auth(admin_session, retailer_session)))
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    passed = sum(1 for _, result in test_results if result)
    total = len(test_results)
    
    for name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {name}")
    
    print(f"\nTotal: {passed}/{total} tests passed ({passed*100//total}%)")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")

if __name__ == "__main__":
    main()
