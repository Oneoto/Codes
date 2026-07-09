#!/usr/bin/env python3
"""
Backend Test Suite for User Management Admin Endpoints
Tests the newly-added admin user management endpoints:
- POST /api/admin/users (create user)
- POST /api/admin/users/{id}/reset-password (reset password)
- GET /api/admin/users/{id}/detail (user detail)
"""
import os
import sys
import requests
import random
import string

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

def login_admin():
    """Login as admin and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/admin/auth/login", json={"username": ADMIN_USERNAME, "password": ADMIN_PASSWORD})
    if resp.status_code == 200:
        print(f"✅ Admin login successful")
        return session
    else:
        print(f"❌ Admin login failed: {resp.status_code} {resp.text}")
        return None

def login_user(email, password):
    """Login as regular user and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password})
    if resp.status_code == 200:
        return session
    else:
        print(f"❌ Login failed for {email}: {resp.status_code} {resp.text}")
        return None

def generate_random_email():
    """Generate random email for testing"""
    rand = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
    return f"testmfr-{rand}@procur.in"

def test_create_user_valid_manufacturer(admin_session):
    """Test 1: Create valid manufacturer user"""
    print("\n=== Test 1: Create Valid Manufacturer User ===")
    
    try:
        email = generate_random_email()
        payload = {
            "email": email,
            "password": "Test@12345",
            "role": "manufacturer",
            "name": "Test Manufacturer"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users", json=payload)
        
        if resp.status_code != 201:
            return log_test("Create valid manufacturer", False, f"Expected 201, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Create valid manufacturer", False, f"Response ok: false - {data.get('error')}")
        
        user = data.get('user', {})
        checks = []
        checks.append(user.get('role') == 'manufacturer')
        checks.append(user.get('onboardingCompleted') == False)
        checks.append(user.get('status') == 'active')
        checks.append('password_hash' not in user)
        checks.append(user.get('email') == email)
        
        details = f"Created user: {user.get('email')}, role: {user.get('role')}, status: {user.get('status')}, onboardingCompleted: {user.get('onboardingCompleted')}"
        
        # Store for later tests
        global created_manufacturer_id, created_manufacturer_email
        created_manufacturer_id = user.get('id')
        created_manufacturer_email = email
        
        return log_test("Create valid manufacturer", all(checks), details)
    except Exception as e:
        return log_test("Create valid manufacturer", False, str(e))

def test_create_user_missing_password(admin_session):
    """Test 2: Create user with missing/short password"""
    print("\n=== Test 2: Create User - Missing/Short Password ===")
    
    try:
        email = generate_random_email()
        payload = {
            "email": email,
            "password": "123",  # Too short
            "role": "manufacturer",
            "name": "Test User"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users", json=payload)
        
        if resp.status_code != 400:
            return log_test("Create user - short password", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'Password must be at least 6 characters' in error:
            return log_test("Create user - short password", True, f"Correctly rejected: {error}")
        else:
            return log_test("Create user - short password", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Create user - short password", False, str(e))

def test_create_user_invalid_email(admin_session):
    """Test 3: Create user with invalid email"""
    print("\n=== Test 3: Create User - Invalid Email ===")
    
    try:
        payload = {
            "email": "not-an-email",
            "password": "Test@12345",
            "role": "manufacturer",
            "name": "Test User"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users", json=payload)
        
        if resp.status_code != 400:
            return log_test("Create user - invalid email", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'valid email' in error.lower():
            return log_test("Create user - invalid email", True, f"Correctly rejected: {error}")
        else:
            return log_test("Create user - invalid email", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Create user - invalid email", False, str(e))

def test_create_user_invalid_role(admin_session):
    """Test 4: Create user with invalid role"""
    print("\n=== Test 4: Create User - Invalid Role ===")
    
    try:
        email = generate_random_email()
        payload = {
            "email": email,
            "password": "Test@12345",
            "role": "ceo",  # Invalid role
            "name": "Test User"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users", json=payload)
        
        if resp.status_code != 400:
            return log_test("Create user - invalid role", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'Role must be manufacturer or retailer' in error:
            return log_test("Create user - invalid role", True, f"Correctly rejected: {error}")
        else:
            return log_test("Create user - invalid role", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Create user - invalid role", False, str(e))

def test_create_user_duplicate_email(admin_session):
    """Test 5: Create user with duplicate email"""
    print("\n=== Test 5: Create User - Duplicate Email ===")
    
    try:
        # Use the email from test 1
        payload = {
            "email": created_manufacturer_email,
            "password": "Test@12345",
            "role": "manufacturer",
            "name": "Duplicate User"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users", json=payload)
        
        if resp.status_code != 400:
            return log_test("Create user - duplicate email", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'already exists' in error.lower():
            return log_test("Create user - duplicate email", True, f"Correctly rejected: {error}")
        else:
            return log_test("Create user - duplicate email", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Create user - duplicate email", False, str(e))

def test_create_user_valid_retailer(admin_session):
    """Test 6: Create valid retailer user"""
    print("\n=== Test 6: Create Valid Retailer User ===")
    
    try:
        email = generate_random_email()
        payload = {
            "email": email,
            "password": "Test@12345",
            "role": "retailer",
            "name": "Test Retailer"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users", json=payload)
        
        if resp.status_code != 201:
            return log_test("Create valid retailer", False, f"Expected 201, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Create valid retailer", False, f"Response ok: false - {data.get('error')}")
        
        user = data.get('user', {})
        checks = []
        checks.append(user.get('role') == 'retailer')
        checks.append(user.get('status') == 'active')
        
        details = f"Created retailer: {user.get('email')}, role: {user.get('role')}"
        
        return log_test("Create valid retailer", all(checks), details)
    except Exception as e:
        return log_test("Create valid retailer", False, str(e))

def test_reset_password_valid(admin_session):
    """Test 7: Reset password for manufacturer user"""
    print("\n=== Test 7: Reset Password - Valid ===")
    
    try:
        payload = {
            "password": "NewPass@2026"
        }
        
        resp = admin_session.post(f"{API_BASE}/admin/users/{created_manufacturer_id}/reset-password", json=payload)
        
        if resp.status_code != 200:
            return log_test("Reset password - valid", False, f"Expected 200, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Reset password - valid", False, f"Response ok: false - {data.get('error')}")
        
        return log_test("Reset password - valid", True, f"Password reset successful for user {created_manufacturer_id}")
    except Exception as e:
        return log_test("Reset password - valid", False, str(e))

def test_reset_password_verify_login():
    """Test 8: Verify user can login with new password"""
    print("\n=== Test 8: Verify Login with New Password ===")
    
    try:
        session = requests.Session()
        resp = session.post(f"{API_BASE}/auth/login", json={
            "email": created_manufacturer_email,
            "password": "NewPass@2026"
        })
        
        if resp.status_code != 200:
            return log_test("Verify login with new password", False, f"Login failed: {resp.status_code}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Verify login with new password", False, f"Login failed: {data.get('error')}")
        
        return log_test("Verify login with new password", True, f"User can login with new password")
    except Exception as e:
        return log_test("Verify login with new password", False, str(e))

def test_reset_password_admin_blocked(admin_session):
    """Test 9: Try to reset admin password (should be blocked)"""
    print("\n=== Test 9: Reset Password - Admin Blocked ===")
    
    try:
        # First, get admin user ID
        resp = admin_session.get(f"{API_BASE}/admin/users?q={ADMIN_USERNAME}")
        if resp.status_code != 200:
            return log_test("Reset password - admin blocked", False, f"Failed to get admin user: {resp.status_code}")
        
        data = resp.json()
        users = data.get('users', [])
        if len(users) == 0:
            return log_test("Reset password - admin blocked", False, "Admin user not found")
        
        admin_id = users[0].get('id')
        
        # Try to reset admin password
        payload = {"password": "NewAdminPass@2026"}
        resp = admin_session.post(f"{API_BASE}/admin/users/{admin_id}/reset-password", json=payload)
        
        if resp.status_code != 400:
            return log_test("Reset password - admin blocked", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'Admin passwords cannot be reset' in error:
            return log_test("Reset password - admin blocked", True, f"Correctly blocked: {error}")
        else:
            return log_test("Reset password - admin blocked", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Reset password - admin blocked", False, str(e))

def test_reset_password_unknown_id(admin_session):
    """Test 10: Reset password for unknown user ID"""
    print("\n=== Test 10: Reset Password - Unknown ID ===")
    
    try:
        unknown_id = "00000000-0000-0000-0000-000000000000"
        payload = {"password": "NewPass@2026"}
        
        resp = admin_session.post(f"{API_BASE}/admin/users/{unknown_id}/reset-password", json=payload)
        
        if resp.status_code != 400:
            return log_test("Reset password - unknown id", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'User not found' in error:
            return log_test("Reset password - unknown id", True, f"Correctly rejected: {error}")
        else:
            return log_test("Reset password - unknown id", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Reset password - unknown id", False, str(e))

def test_reset_password_short(admin_session):
    """Test 11: Reset password with short password"""
    print("\n=== Test 11: Reset Password - Short Password ===")
    
    try:
        payload = {"password": "123"}  # Too short
        
        resp = admin_session.post(f"{API_BASE}/admin/users/{created_manufacturer_id}/reset-password", json=payload)
        
        if resp.status_code != 400:
            return log_test("Reset password - short password", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'Password must be at least 6 characters' in error:
            return log_test("Reset password - short password", True, f"Correctly rejected: {error}")
        else:
            return log_test("Reset password - short password", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("Reset password - short password", False, str(e))

def test_user_detail_manufacturer(admin_session):
    """Test 12: Get user detail for manufacturer"""
    print("\n=== Test 12: User Detail - Manufacturer ===")
    
    try:
        # Get seller@procur.in user ID first
        resp = admin_session.get(f"{API_BASE}/admin/users?q=seller@procur.in")
        if resp.status_code != 200:
            return log_test("User detail - manufacturer", False, f"Failed to get user: {resp.status_code}")
        
        data = resp.json()
        users = data.get('users', [])
        if len(users) == 0:
            return log_test("User detail - manufacturer", False, "Manufacturer user not found")
        
        user_id = users[0].get('id')
        
        # Get user detail
        resp = admin_session.get(f"{API_BASE}/admin/users/{user_id}/detail")
        
        if resp.status_code != 200:
            return log_test("User detail - manufacturer", False, f"Expected 200, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("User detail - manufacturer", False, f"Response ok: false - {data.get('error')}")
        
        user = data.get('user', {})
        stats = data.get('stats', {})
        products = data.get('products', [])
        seller_orders = data.get('sellerOrders', [])
        
        checks = []
        checks.append('productsTotal' in stats)
        checks.append('ordersTotal' in stats)
        checks.append('revenue' in stats)
        checks.append(isinstance(products, list))
        checks.append(isinstance(seller_orders, list))
        
        details = f"User: {user.get('email')}, Products: {stats.get('productsTotal')}, Orders: {stats.get('ordersTotal')}, Revenue: ₹{stats.get('revenue')}"
        
        return log_test("User detail - manufacturer", all(checks), details)
    except Exception as e:
        return log_test("User detail - manufacturer", False, str(e))

def test_user_detail_retailer(admin_session):
    """Test 13: Get user detail for retailer"""
    print("\n=== Test 13: User Detail - Retailer ===")
    
    try:
        # Get demo@procur.in user ID first
        resp = admin_session.get(f"{API_BASE}/admin/users?q=demo@procur.in")
        if resp.status_code != 200:
            return log_test("User detail - retailer", False, f"Failed to get user: {resp.status_code}")
        
        data = resp.json()
        users = data.get('users', [])
        if len(users) == 0:
            return log_test("User detail - retailer", False, "Retailer user not found")
        
        user_id = users[0].get('id')
        
        # Get user detail
        resp = admin_session.get(f"{API_BASE}/admin/users/{user_id}/detail")
        
        if resp.status_code != 200:
            return log_test("User detail - retailer", False, f"Expected 200, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("User detail - retailer", False, f"Response ok: false - {data.get('error')}")
        
        user = data.get('user', {})
        stats = data.get('stats', {})
        orders = data.get('orders', [])
        
        checks = []
        checks.append('ordersTotal' in stats)
        checks.append('spend' in stats)
        checks.append('delivered' in stats)
        checks.append(isinstance(orders, list))
        
        details = f"User: {user.get('email')}, Orders: {stats.get('ordersTotal')}, Spend: ₹{stats.get('spend')}, Delivered: {stats.get('delivered')}"
        
        return log_test("User detail - retailer", all(checks), details)
    except Exception as e:
        return log_test("User detail - retailer", False, str(e))

def test_user_detail_unknown_id(admin_session):
    """Test 14: Get user detail for unknown ID"""
    print("\n=== Test 14: User Detail - Unknown ID ===")
    
    try:
        unknown_id = "00000000-0000-0000-0000-000000000000"
        resp = admin_session.get(f"{API_BASE}/admin/users/{unknown_id}/detail")
        
        if resp.status_code != 404:
            return log_test("User detail - unknown id", False, f"Expected 404, got {resp.status_code}")
        
        data = resp.json()
        error = data.get('error', '')
        
        if 'User not found' in error:
            return log_test("User detail - unknown id", True, f"Correctly returned 404: {error}")
        else:
            return log_test("User detail - unknown id", False, f"Wrong error message: {error}")
    except Exception as e:
        return log_test("User detail - unknown id", False, str(e))

def test_auth_boundaries_unauthenticated():
    """Test 15: Unauthenticated access to admin endpoints"""
    print("\n=== Test 15: Auth Boundaries - Unauthenticated ===")
    
    try:
        session = requests.Session()  # No login
        
        # Test all three endpoints
        resp1 = session.post(f"{API_BASE}/admin/users", json={"email": "test@test.com", "password": "test123", "role": "retailer"})
        resp2 = session.post(f"{API_BASE}/admin/users/some-id/reset-password", json={"password": "test123"})
        resp3 = session.get(f"{API_BASE}/admin/users/some-id/detail")
        
        checks = []
        checks.append(resp1.status_code == 403)
        checks.append(resp2.status_code == 403)
        checks.append(resp3.status_code == 403)
        
        details = f"Create: {resp1.status_code}, Reset: {resp2.status_code}, Detail: {resp3.status_code}"
        
        return log_test("Auth boundaries - unauthenticated", all(checks), details)
    except Exception as e:
        return log_test("Auth boundaries - unauthenticated", False, str(e))

def test_auth_boundaries_retailer():
    """Test 16: Retailer access to admin endpoints"""
    print("\n=== Test 16: Auth Boundaries - Retailer ===")
    
    try:
        retailer_session = login_user(RETAILER_EMAIL, RETAILER_PASSWORD)
        if not retailer_session:
            return log_test("Auth boundaries - retailer", False, "Failed to login as retailer")
        
        # Test all three endpoints
        resp1 = retailer_session.post(f"{API_BASE}/admin/users", json={"email": "test@test.com", "password": "test123", "role": "retailer"})
        resp2 = retailer_session.post(f"{API_BASE}/admin/users/some-id/reset-password", json={"password": "test123"})
        resp3 = retailer_session.get(f"{API_BASE}/admin/users/some-id/detail")
        
        checks = []
        checks.append(resp1.status_code == 403)
        checks.append(resp2.status_code == 403)
        checks.append(resp3.status_code == 403)
        
        details = f"Create: {resp1.status_code}, Reset: {resp2.status_code}, Detail: {resp3.status_code}"
        
        return log_test("Auth boundaries - retailer", all(checks), details)
    except Exception as e:
        return log_test("Auth boundaries - retailer", False, str(e))

def test_auth_boundaries_manufacturer():
    """Test 17: Manufacturer access to admin endpoints"""
    print("\n=== Test 17: Auth Boundaries - Manufacturer ===")
    
    try:
        mfr_session = login_user(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not mfr_session:
            return log_test("Auth boundaries - manufacturer", False, "Failed to login as manufacturer")
        
        # Test all three endpoints
        resp1 = mfr_session.post(f"{API_BASE}/admin/users", json={"email": "test@test.com", "password": "test123", "role": "retailer"})
        resp2 = mfr_session.post(f"{API_BASE}/admin/users/some-id/reset-password", json={"password": "test123"})
        resp3 = mfr_session.get(f"{API_BASE}/admin/users/some-id/detail")
        
        checks = []
        checks.append(resp1.status_code == 403)
        checks.append(resp2.status_code == 403)
        checks.append(resp3.status_code == 403)
        
        details = f"Create: {resp1.status_code}, Reset: {resp2.status_code}, Detail: {resp3.status_code}"
        
        return log_test("Auth boundaries - manufacturer", all(checks), details)
    except Exception as e:
        return log_test("Auth boundaries - manufacturer", False, str(e))

def test_regression_status_endpoint(admin_session):
    """Test 18: Regression - Status endpoint still works"""
    print("\n=== Test 18: Regression - Status Endpoint ===")
    
    try:
        # Get a non-admin user
        resp = admin_session.get(f"{API_BASE}/admin/users?role=retailer")
        if resp.status_code != 200:
            return log_test("Regression - status endpoint", False, f"Failed to get users: {resp.status_code}")
        
        data = resp.json()
        users = data.get('users', [])
        if len(users) == 0:
            return log_test("Regression - status endpoint", False, "No retailer users found")
        
        user_id = users[0].get('id')
        
        # Suspend user
        resp = admin_session.post(f"{API_BASE}/admin/users/{user_id}/status", json={"status": "suspended"})
        if resp.status_code != 200:
            return log_test("Regression - status endpoint", False, f"Suspend failed: {resp.status_code}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Regression - status endpoint", False, f"Suspend failed: {data.get('error')}")
        
        # Reactivate user
        resp = admin_session.post(f"{API_BASE}/admin/users/{user_id}/status", json={"status": "active"})
        if resp.status_code != 200:
            return log_test("Regression - status endpoint", False, f"Reactivate failed: {resp.status_code}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Regression - status endpoint", False, f"Reactivate failed: {data.get('error')}")
        
        return log_test("Regression - status endpoint", True, "Status endpoint working correctly")
    except Exception as e:
        return log_test("Regression - status endpoint", False, str(e))

def main():
    """Run all tests"""
    print("=" * 80)
    print("USER MANAGEMENT ADMIN ENDPOINTS - BACKEND TEST SUITE")
    print("=" * 80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print("=" * 80)
    
    # Login as admin
    admin_session = login_admin()
    if not admin_session:
        print("\n❌ FATAL: Admin login failed. Cannot proceed with tests.")
        sys.exit(1)
    
    results = []
    
    # ENDPOINT 1: Create User Tests
    print("\n" + "=" * 80)
    print("ENDPOINT 1: POST /api/admin/users (Create User)")
    print("=" * 80)
    results.append(test_create_user_valid_manufacturer(admin_session))
    results.append(test_create_user_missing_password(admin_session))
    results.append(test_create_user_invalid_email(admin_session))
    results.append(test_create_user_invalid_role(admin_session))
    results.append(test_create_user_duplicate_email(admin_session))
    results.append(test_create_user_valid_retailer(admin_session))
    
    # ENDPOINT 2: Reset Password Tests
    print("\n" + "=" * 80)
    print("ENDPOINT 2: POST /api/admin/users/{id}/reset-password")
    print("=" * 80)
    results.append(test_reset_password_valid(admin_session))
    results.append(test_reset_password_verify_login())
    results.append(test_reset_password_admin_blocked(admin_session))
    results.append(test_reset_password_unknown_id(admin_session))
    results.append(test_reset_password_short(admin_session))
    
    # ENDPOINT 3: User Detail Tests
    print("\n" + "=" * 80)
    print("ENDPOINT 3: GET /api/admin/users/{id}/detail")
    print("=" * 80)
    results.append(test_user_detail_manufacturer(admin_session))
    results.append(test_user_detail_retailer(admin_session))
    results.append(test_user_detail_unknown_id(admin_session))
    
    # AUTH BOUNDARIES Tests
    print("\n" + "=" * 80)
    print("AUTH BOUNDARIES")
    print("=" * 80)
    results.append(test_auth_boundaries_unauthenticated())
    results.append(test_auth_boundaries_retailer())
    results.append(test_auth_boundaries_manufacturer())
    
    # REGRESSION Tests
    print("\n" + "=" * 80)
    print("REGRESSION TESTS")
    print("=" * 80)
    results.append(test_regression_status_endpoint(admin_session))
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    passed = sum(results)
    total = len(results)
    percentage = (passed / total * 100) if total > 0 else 0
    
    print(f"Total Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {percentage:.1f}%")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED!")
        sys.exit(0)
    else:
        print(f"\n❌ {total - passed} TEST(S) FAILED")
        sys.exit(1)

if __name__ == "__main__":
    main()
