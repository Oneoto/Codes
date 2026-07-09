#!/usr/bin/env python3
"""
Backend Test Suite for Sprint 3.6 - Super Admin Panel
Tests admin authentication, dashboard, users, products, orders, reports, marketing, and settings.
"""
import os
import sys
import requests
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test users
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"
MANUFACTURER_EMAIL = "seller@procur.in"
MANUFACTURER_PASSWORD = "Seller@2026"

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    return passed

def admin_login(username, password):
    """Admin login via /api/admin/auth/login"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/admin/auth/login", json={"username": username, "password": password})
    if resp.status_code == 200:
        return session
    else:
        print(f"❌ Admin login failed for {username}: {resp.status_code} {resp.text}")
        return None

def login(email, password):
    """Regular login via /api/auth/login"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password})
    if resp.status_code == 200:
        return session
    else:
        print(f"❌ Login failed for {email}: {resp.status_code} {resp.text}")
        return None

def test_admin_auth_valid():
    """Test 1: Admin auth - valid login"""
    print("\n=== Test 1: Admin Auth - Valid Login ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin auth - valid login", False, "Login failed")
        
        # Verify we got a valid session by calling /api/auth/me
        resp = session.get(f"{API_BASE}/auth/me")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        assert data.get('authenticated') == True, "Should be authenticated"
        user = data.get('user', {})
        assert user.get('role') == 'admin', f"Expected role 'admin', got {user.get('role')}"
        
        return log_test("Admin auth - valid login", True, f"Logged in as {user.get('name', 'N/A')} (role: admin)")
    except Exception as e:
        return log_test("Admin auth - valid login", False, str(e))

def test_admin_auth_bad_password():
    """Test 2: Admin auth - bad password"""
    print("\n=== Test 2: Admin Auth - Bad Password ===")
    
    try:
        session = requests.Session()
        resp = session.post(f"{API_BASE}/admin/auth/login", json={"username": ADMIN_USERNAME, "password": "wrongpassword"})
        
        assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Admin auth - bad password", True, f"Correctly rejected with 401: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Admin auth - bad password", False, str(e))

def test_admin_auth_wrong_username():
    """Test 3: Admin auth - wrong username"""
    print("\n=== Test 3: Admin Auth - Wrong Username ===")
    
    try:
        session = requests.Session()
        resp = session.post(f"{API_BASE}/admin/auth/login", json={"username": "wronguser", "password": ADMIN_PASSWORD})
        
        assert resp.status_code == 401, f"Expected 401, got {resp.status_code}"
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Admin auth - wrong username", True, f"Correctly rejected with 401: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Admin auth - wrong username", False, str(e))

def test_legacy_auth_accepts_username():
    """Test 4: Legacy /api/auth/login accepts username"""
    print("\n=== Test 4: Legacy Auth Accepts Username ===")
    
    try:
        session = requests.Session()
        resp = session.post(f"{API_BASE}/auth/login", json={"username": ADMIN_USERNAME, "password": ADMIN_PASSWORD})
        
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        user = data.get('user', {})
        assert user.get('role') == 'admin', f"Expected role 'admin', got {user.get('role')}"
        
        return log_test("Legacy auth accepts username", True, f"Logged in via /api/auth/login with username")
    except Exception as e:
        return log_test("Legacy auth accepts username", False, str(e))

def test_auth_boundaries_retailer():
    """Test 5: Auth boundaries - retailer gets 403 on admin endpoints"""
    print("\n=== Test 5: Auth Boundaries - Retailer 403 ===")
    
    try:
        session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
        if not session:
            return log_test("Auth boundaries - retailer 403", False, "Retailer login failed")
        
        # Try to access admin dashboard
        resp = session.get(f"{API_BASE}/admin/dashboard")
        assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Auth boundaries - retailer 403", True, f"Retailer correctly blocked with 403: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Auth boundaries - retailer 403", False, str(e))

def test_auth_boundaries_manufacturer():
    """Test 6: Auth boundaries - manufacturer gets 403 on admin endpoints"""
    print("\n=== Test 6: Auth Boundaries - Manufacturer 403 ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Auth boundaries - manufacturer 403", False, "Manufacturer login failed")
        
        # Try to access admin dashboard
        resp = session.get(f"{API_BASE}/admin/dashboard")
        assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Auth boundaries - manufacturer 403", True, f"Manufacturer correctly blocked with 403: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Auth boundaries - manufacturer 403", False, str(e))

def test_admin_dashboard():
    """Test 7: GET /api/admin/dashboard"""
    print("\n=== Test 7: Admin Dashboard ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin dashboard", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/dashboard")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        stats = data.get('stats', {})
        
        # Verify structure
        assert 'users' in stats, "stats should have 'users'"
        assert 'products' in stats, "stats should have 'products'"
        assert 'orders' in stats, "stats should have 'orders'"
        assert 'sellerOrders' in stats, "stats should have 'sellerOrders'"
        assert 'finance' in stats, "stats should have 'finance'"
        assert 'trend' in stats, "stats should have 'trend'"
        
        # Verify users structure
        users = stats['users']
        assert 'total' in users, "users should have 'total'"
        assert 'retailers' in users, "users should have 'retailers'"
        assert 'manufacturers' in users, "users should have 'manufacturers'"
        
        # Verify trend is an array with 30 days
        trend = stats['trend']
        assert isinstance(trend, list), "trend should be an array"
        assert len(trend) == 30, f"trend should have 30 days, got {len(trend)}"
        
        details = f"Users: {users.get('total', 0)}, Products: {stats.get('products', {}).get('total', 0)}, Orders: {stats.get('orders', {}).get('total', 0)}, Trend days: {len(trend)}"
        return log_test("Admin dashboard", True, details)
    except Exception as e:
        return log_test("Admin dashboard", False, str(e))

def test_admin_users_list():
    """Test 8: GET /api/admin/users"""
    print("\n=== Test 8: Admin Users List ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin users list", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/users")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        users = data.get('users', [])
        assert isinstance(users, list), "users should be an array"
        
        return log_test("Admin users list", True, f"Retrieved {len(users)} users")
    except Exception as e:
        return log_test("Admin users list", False, str(e))

def test_admin_users_filter_role():
    """Test 9: GET /api/admin/users?role=retailer"""
    print("\n=== Test 9: Admin Users Filter by Role ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin users filter by role", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/users?role=retailer")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        users = data.get('users', [])
        
        # Verify all users are retailers
        for user in users:
            assert user.get('role') == 'retailer', f"Expected role 'retailer', got {user.get('role')}"
        
        return log_test("Admin users filter by role", True, f"Retrieved {len(users)} retailers")
    except Exception as e:
        return log_test("Admin users filter by role", False, str(e))

def test_admin_users_search():
    """Test 10: GET /api/admin/users?q=stupidsid"""
    print("\n=== Test 10: Admin Users Search ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin users search", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/users?q=stupidsid")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        users = data.get('users', [])
        
        # Should find at least the admin user
        assert len(users) > 0, "Should find at least one user matching 'stupidsid'"
        
        # Verify the admin user is in the results
        found_admin = False
        for user in users:
            if user.get('username') == 'stupidsid' or 'stupidsid' in user.get('email', '').lower():
                found_admin = True
                break
        
        assert found_admin, "Should find the admin user 'stupidsid'"
        
        return log_test("Admin users search", True, f"Found {len(users)} users matching 'stupidsid'")
    except Exception as e:
        return log_test("Admin users search", False, str(e))

def test_admin_users_set_status_suspended():
    """Test 11: POST /api/admin/users/:id/status - set suspended"""
    print("\n=== Test 11: Admin Users Set Status - Suspended ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin users set status - suspended", False, "Admin login failed")
        
        # First, get a user (retailer) to suspend
        resp = session.get(f"{API_BASE}/admin/users?role=retailer")
        data = resp.json()
        users = data.get('users', [])
        
        if len(users) == 0:
            return log_test("Admin users set status - suspended", False, "No retailer users found to test")
        
        user_id = users[0].get('id')
        
        # Set status to suspended
        resp = session.post(f"{API_BASE}/admin/users/{user_id}/status", json={"status": "suspended"})
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        
        return log_test("Admin users set status - suspended", True, f"Successfully suspended user {user_id}")
    except Exception as e:
        return log_test("Admin users set status - suspended", False, str(e))

def test_admin_users_set_status_invalid():
    """Test 12: POST /api/admin/users/:id/status - invalid status"""
    print("\n=== Test 12: Admin Users Set Status - Invalid ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin users set status - invalid", False, "Admin login failed")
        
        # Get a user
        resp = session.get(f"{API_BASE}/admin/users?role=retailer")
        data = resp.json()
        users = data.get('users', [])
        
        if len(users) == 0:
            return log_test("Admin users set status - invalid", False, "No users found to test")
        
        user_id = users[0].get('id')
        
        # Try invalid status
        resp = session.post(f"{API_BASE}/admin/users/{user_id}/status", json={"status": "invalid_status"})
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Admin users set status - invalid", True, f"Correctly rejected invalid status with 400: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Admin users set status - invalid", False, str(e))

def test_admin_users_set_status_unknown_id():
    """Test 13: POST /api/admin/users/:id/status - unknown id"""
    print("\n=== Test 13: Admin Users Set Status - Unknown ID ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin users set status - unknown id", False, "Admin login failed")
        
        # Try with a random UUID
        resp = session.post(f"{API_BASE}/admin/users/00000000-0000-0000-0000-000000000000/status", json={"status": "suspended"})
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Admin users set status - unknown id", True, f"Correctly rejected unknown id with 400: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Admin users set status - unknown id", False, str(e))

def test_admin_products_list():
    """Test 14: GET /api/admin/products"""
    print("\n=== Test 14: Admin Products List ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin products list", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/products")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        products = data.get('products', [])
        assert isinstance(products, list), "products should be an array"
        
        # Verify pricing fields are present
        if len(products) > 0:
            product = products[0]
            assert 'basePrice' in product, "product should have 'basePrice'"
            assert 'retailerPrice' in product, "product should have 'retailerPrice'"
            assert 'payoutPrice' in product, "product should have 'payoutPrice'"
        
        return log_test("Admin products list", True, f"Retrieved {len(products)} products with pricing fields")
    except Exception as e:
        return log_test("Admin products list", False, str(e))

def test_admin_products_publish_toggle():
    """Test 15: POST /api/admin/products/:id/publish"""
    print("\n=== Test 15: Admin Products Publish Toggle ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin products publish toggle", False, "Admin login failed")
        
        # Get a product
        resp = session.get(f"{API_BASE}/admin/products")
        data = resp.json()
        products = data.get('products', [])
        
        if len(products) == 0:
            return log_test("Admin products publish toggle", False, "No products found to test")
        
        product_id = products[0].get('id')
        current_published = products[0].get('published', True)
        
        # Toggle published flag
        resp = session.post(f"{API_BASE}/admin/products/{product_id}/publish", json={"published": not current_published})
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        
        return log_test("Admin products publish toggle", True, f"Successfully toggled published flag for product {product_id}")
    except Exception as e:
        return log_test("Admin products publish toggle", False, str(e))

def test_admin_orders_list():
    """Test 16: GET /api/admin/orders"""
    print("\n=== Test 16: Admin Orders List ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin orders list", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/orders")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        orders = data.get('orders', [])
        assert isinstance(orders, list), "orders should be an array"
        
        return log_test("Admin orders list", True, f"Retrieved {len(orders)} orders")
    except Exception as e:
        return log_test("Admin orders list", False, str(e))

def test_admin_orders_filter_status():
    """Test 17: GET /api/admin/orders?status=placed"""
    print("\n=== Test 17: Admin Orders Filter by Status ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin orders filter by status", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/orders?status=placed")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        orders = data.get('orders', [])
        
        # Verify all orders have status 'placed'
        for order in orders:
            assert order.get('status') == 'placed', f"Expected status 'placed', got {order.get('status')}"
        
        return log_test("Admin orders filter by status", True, f"Retrieved {len(orders)} orders with status 'placed'")
    except Exception as e:
        return log_test("Admin orders filter by status", False, str(e))

def test_admin_reports():
    """Test 18: GET /api/admin/reports?days=30"""
    print("\n=== Test 18: Admin Reports ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Admin reports", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/reports?days=30")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        report = data.get('report', {})
        
        # Verify structure
        assert 'totals' in report, "report should have 'totals'"
        assert 'trend' in report, "report should have 'trend'"
        assert 'topSellers' in report, "report should have 'topSellers'"
        
        totals = report['totals']
        assert 'gmv' in totals, "totals should have 'gmv'"
        assert 'commission' in totals, "totals should have 'commission'"
        assert 'payout' in totals, "totals should have 'payout'"
        
        trend = report['trend']
        assert isinstance(trend, list), "trend should be an array"
        
        topSellers = report['topSellers']
        assert isinstance(topSellers, list), "topSellers should be an array"
        
        details = f"GMV: ₹{totals.get('gmv', 0)}, Commission: ₹{totals.get('commission', 0)}, Trend points: {len(trend)}, Top sellers: {len(topSellers)}"
        return log_test("Admin reports", True, details)
    except Exception as e:
        return log_test("Admin reports", False, str(e))

def test_marketing_create_promo_valid():
    """Test 19: POST /api/admin/marketing/promos - valid promo"""
    print("\n=== Test 19: Marketing Create Promo - Valid ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Marketing create promo - valid", False, "Admin login failed")
        
        promo_data = {
            "code": "WELCOME10",
            "kind": "percent",
            "value": 10,
            "minOrder": 500,
            "usageLimit": 100,
            "description": "Welcome discount"
        }
        
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json=promo_data)
        
        # Could be 200 if already exists, or 200 if created
        if resp.status_code == 400:
            data = resp.json()
            if 'already exists' in data.get('error', '').lower():
                return log_test("Marketing create promo - valid", True, "Promo already exists (expected)")
        
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        promo = data.get('promo', {})
        assert promo.get('code') == 'WELCOME10', f"Expected code 'WELCOME10', got {promo.get('code')}"
        
        return log_test("Marketing create promo - valid", True, f"Created promo {promo.get('code')}")
    except Exception as e:
        return log_test("Marketing create promo - valid", False, str(e))

def test_marketing_create_promo_duplicate():
    """Test 20: POST /api/admin/marketing/promos - duplicate code"""
    print("\n=== Test 20: Marketing Create Promo - Duplicate ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Marketing create promo - duplicate", False, "Admin login failed")
        
        # First create a promo
        promo_data = {
            "code": "TESTDUPE",
            "kind": "flat",
            "value": 50,
            "minOrder": 1000
        }
        
        resp1 = session.post(f"{API_BASE}/admin/marketing/promos", json=promo_data)
        # Ignore first response (might already exist)
        
        # Try to create again
        resp2 = session.post(f"{API_BASE}/admin/marketing/promos", json=promo_data)
        assert resp2.status_code == 400, f"Expected 400, got {resp2.status_code}"
        
        data = resp2.json()
        assert data.get('ok') == False, "Response should have ok: false"
        assert 'already exists' in data.get('error', '').lower(), "Error should mention 'already exists'"
        
        return log_test("Marketing create promo - duplicate", True, f"Correctly rejected duplicate with 400: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Marketing create promo - duplicate", False, str(e))

def test_marketing_create_promo_invalid_percent():
    """Test 21: POST /api/admin/marketing/promos - percent > 90"""
    print("\n=== Test 21: Marketing Create Promo - Invalid Percent ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Marketing create promo - invalid percent", False, "Admin login failed")
        
        promo_data = {
            "code": "INVALID99",
            "kind": "percent",
            "value": 95,
            "minOrder": 500
        }
        
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json=promo_data)
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        assert '90' in data.get('error', ''), "Error should mention max 90"
        
        return log_test("Marketing create promo - invalid percent", True, f"Correctly rejected percent > 90 with 400: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Marketing create promo - invalid percent", False, str(e))

def test_marketing_toggle_promo():
    """Test 22: POST /api/admin/marketing/promos/:id/toggle"""
    print("\n=== Test 22: Marketing Toggle Promo ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Marketing toggle promo", False, "Admin login failed")
        
        # Get list of promos
        resp = session.get(f"{API_BASE}/admin/marketing/promos")
        data = resp.json()
        promos = data.get('promos', [])
        
        if len(promos) == 0:
            return log_test("Marketing toggle promo", False, "No promos found to test")
        
        promo_id = promos[0].get('id')
        
        # Toggle active flag
        resp = session.post(f"{API_BASE}/admin/marketing/promos/{promo_id}/toggle", json={})
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        
        return log_test("Marketing toggle promo", True, f"Successfully toggled promo {promo_id}")
    except Exception as e:
        return log_test("Marketing toggle promo", False, str(e))

def test_marketing_delete_promo():
    """Test 23: DELETE /api/admin/marketing/promos/:id"""
    print("\n=== Test 23: Marketing Delete Promo ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Marketing delete promo", False, "Admin login failed")
        
        # Create a promo to delete
        promo_data = {
            "code": "TODELETE",
            "kind": "flat",
            "value": 25,
            "minOrder": 500
        }
        
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json=promo_data)
        if resp.status_code == 200:
            data = resp.json()
            promo_id = data.get('promo', {}).get('id')
        else:
            # If already exists, get it from list
            resp = session.get(f"{API_BASE}/admin/marketing/promos")
            data = resp.json()
            promos = data.get('promos', [])
            promo = next((p for p in promos if p.get('code') == 'TODELETE'), None)
            if not promo:
                return log_test("Marketing delete promo", False, "Could not create or find promo to delete")
            promo_id = promo.get('id')
        
        # Delete the promo
        resp = session.delete(f"{API_BASE}/admin/marketing/promos/{promo_id}")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        
        return log_test("Marketing delete promo", True, f"Successfully deleted promo {promo_id}")
    except Exception as e:
        return log_test("Marketing delete promo", False, str(e))

def test_settings_get():
    """Test 24: GET /api/admin/settings"""
    print("\n=== Test 24: Settings Get ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Settings get", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/settings")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        settings = data.get('settings', {})
        
        # Verify defaults
        assert 'retailerMarkupPct' in settings, "settings should have 'retailerMarkupPct'"
        assert 'platformCommissionPct' in settings, "settings should have 'platformCommissionPct'"
        assert settings.get('retailerMarkupPct') == 20, f"Expected retailerMarkupPct 20, got {settings.get('retailerMarkupPct')}"
        assert settings.get('platformCommissionPct') == 10, f"Expected platformCommissionPct 10, got {settings.get('platformCommissionPct')}"
        
        return log_test("Settings get", True, f"Retrieved settings: markup={settings.get('retailerMarkupPct')}%, commission={settings.get('platformCommissionPct')}%")
    except Exception as e:
        return log_test("Settings get", False, str(e))

def test_settings_update_valid():
    """Test 25: POST /api/admin/settings - valid update"""
    print("\n=== Test 25: Settings Update - Valid ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Settings update - valid", False, "Admin login failed")
        
        # Update platformCommissionPct to 12
        resp = session.post(f"{API_BASE}/admin/settings", json={"platformCommissionPct": 12})
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        settings = data.get('settings', {})
        assert settings.get('platformCommissionPct') == 12, f"Expected platformCommissionPct 12, got {settings.get('platformCommissionPct')}"
        
        return log_test("Settings update - valid", True, f"Successfully updated platformCommissionPct to 12")
    except Exception as e:
        return log_test("Settings update - valid", False, str(e))

def test_settings_update_negative():
    """Test 26: POST /api/admin/settings - negative value"""
    print("\n=== Test 26: Settings Update - Negative Value ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Settings update - negative value", False, "Admin login failed")
        
        resp = session.post(f"{API_BASE}/admin/settings", json={"platformCommissionPct": -5})
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Settings update - negative value", True, f"Correctly rejected negative value with 400: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Settings update - negative value", False, str(e))

def test_settings_update_empty():
    """Test 27: POST /api/admin/settings - empty body"""
    print("\n=== Test 27: Settings Update - Empty Body ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Settings update - empty body", False, "Admin login failed")
        
        resp = session.post(f"{API_BASE}/admin/settings", json={})
        assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == False, "Response should have ok: false"
        
        return log_test("Settings update - empty body", True, f"Correctly rejected empty body with 400: {data.get('error', 'N/A')}")
    except Exception as e:
        return log_test("Settings update - empty body", False, str(e))

def test_settings_reset_commission():
    """Test 28: Reset commission back to 10"""
    print("\n=== Test 28: Settings Reset Commission ===")
    
    try:
        session = admin_login(ADMIN_USERNAME, ADMIN_PASSWORD)
        if not session:
            return log_test("Settings reset commission", False, "Admin login failed")
        
        # Reset platformCommissionPct to 10
        resp = session.post(f"{API_BASE}/admin/settings", json={"platformCommissionPct": 10})
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        settings = data.get('settings', {})
        assert settings.get('platformCommissionPct') == 10, f"Expected platformCommissionPct 10, got {settings.get('platformCommissionPct')}"
        
        return log_test("Settings reset commission", True, f"Successfully reset platformCommissionPct to 10")
    except Exception as e:
        return log_test("Settings reset commission", False, str(e))

def main():
    """Run all tests"""
    print("=" * 80)
    print("SPRINT 3.6 - SUPER ADMIN PANEL BACKEND TESTS")
    print("=" * 80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print("=" * 80)
    
    results = []
    
    # Admin Auth Tests
    results.append(test_admin_auth_valid())
    results.append(test_admin_auth_bad_password())
    results.append(test_admin_auth_wrong_username())
    results.append(test_legacy_auth_accepts_username())
    
    # Auth Boundaries Tests
    results.append(test_auth_boundaries_retailer())
    results.append(test_auth_boundaries_manufacturer())
    
    # Dashboard Tests
    results.append(test_admin_dashboard())
    
    # Users Tests
    results.append(test_admin_users_list())
    results.append(test_admin_users_filter_role())
    results.append(test_admin_users_search())
    results.append(test_admin_users_set_status_suspended())
    results.append(test_admin_users_set_status_invalid())
    results.append(test_admin_users_set_status_unknown_id())
    
    # Products Tests
    results.append(test_admin_products_list())
    results.append(test_admin_products_publish_toggle())
    
    # Orders Tests
    results.append(test_admin_orders_list())
    results.append(test_admin_orders_filter_status())
    
    # Reports Tests
    results.append(test_admin_reports())
    
    # Marketing Tests
    results.append(test_marketing_create_promo_valid())
    results.append(test_marketing_create_promo_duplicate())
    results.append(test_marketing_create_promo_invalid_percent())
    results.append(test_marketing_toggle_promo())
    results.append(test_marketing_delete_promo())
    
    # Settings Tests
    results.append(test_settings_get())
    results.append(test_settings_update_valid())
    results.append(test_settings_update_negative())
    results.append(test_settings_update_empty())
    results.append(test_settings_reset_commission())
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    passed = sum(results)
    total = len(results)
    print(f"Passed: {passed}/{total} ({100*passed//total}%)")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED!")
        return 0
    else:
        print(f"\n❌ {total - passed} TEST(S) FAILED")
        return 1

if __name__ == "__main__":
    sys.exit(main())
