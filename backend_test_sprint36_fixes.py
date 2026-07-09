#!/usr/bin/env python3
"""
Backend Test Suite for Sprint 3.6 - Super Admin Panel Fixes Re-verification
Tests two specific fixes:
1. Products endpoint now includes computed pricing fields
2. Validation errors now return proper HTTP status codes (400 instead of 200)
"""
import os
import sys
import requests
import random
import string

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Admin credentials
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    return passed

def admin_login():
    """Login as admin and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/admin/auth/login", json={"username": ADMIN_USERNAME, "password": ADMIN_PASSWORD})
    if resp.status_code == 200:
        return session
    else:
        print(f"❌ Admin login failed: {resp.status_code} {resp.text}")
        return None

def test_fix1_products_pricing_fields():
    """
    Fix 1: Products endpoint now includes computed pricing fields
    GET /api/admin/products should return products with:
    - basePrice
    - retailerPrice (= round(basePrice * 1.20))
    - payoutPrice (= round(basePrice * 0.90))
    - commission (= round(basePrice * 0.10))
    - markupPct (= 20)
    - commissionPct (= 10)
    """
    print("\n=== Fix 1: Products Endpoint Includes Computed Pricing Fields ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 1: Products pricing fields", False, "Admin login failed")
        
        resp = session.get(f"{API_BASE}/admin/products")
        if resp.status_code != 200:
            return log_test("Fix 1: Products pricing fields", False, f"Expected 200, got {resp.status_code}")
        
        data = resp.json()
        products = data.get('products', [])
        
        if len(products) == 0:
            return log_test("Fix 1: Products pricing fields", False, "No products found in database")
        
        # Check first product for all required fields
        product = products[0]
        
        required_fields = ['basePrice', 'retailerPrice', 'payoutPrice', 'commission', 'markupPct', 'commissionPct']
        missing_fields = [field for field in required_fields if field not in product]
        
        if missing_fields:
            return log_test("Fix 1: Products pricing fields", False, f"Missing fields: {missing_fields}")
        
        # Verify calculations
        base = product.get('basePrice', 0)
        retailer_price = product.get('retailerPrice', 0)
        payout_price = product.get('payoutPrice', 0)
        commission = product.get('commission', 0)
        markup_pct = product.get('markupPct', 0)
        commission_pct = product.get('commissionPct', 0)
        
        expected_retailer = round(base * 1.20)
        expected_payout = round(base * 0.90)
        expected_commission = round(base * 0.10)
        
        checks = []
        checks.append(retailer_price == expected_retailer)
        checks.append(payout_price == expected_payout)
        checks.append(commission == expected_commission)
        checks.append(markup_pct == 20)
        checks.append(commission_pct == 10)
        
        if not all(checks):
            details = f"Product: {product.get('name')}, Base: ₹{base}, Retail: ₹{retailer_price} (expected {expected_retailer}), Payout: ₹{payout_price} (expected {expected_payout}), Commission: ₹{commission} (expected {expected_commission}), Markup%: {markup_pct}, Commission%: {commission_pct}"
            return log_test("Fix 1: Products pricing fields", False, details)
        
        details = f"Product: {product.get('name')}, Base: ₹{base}, Retail: ₹{retailer_price}, Payout: ₹{payout_price}, Commission: ₹{commission}, Markup%: {markup_pct}, Commission%: {commission_pct}"
        return log_test("Fix 1: Products pricing fields", True, details)
    
    except Exception as e:
        return log_test("Fix 1: Products pricing fields", False, str(e))

def test_fix2_user_status_invalid():
    """Fix 2a: Invalid user status should return 400"""
    print("\n=== Fix 2a: Invalid User Status Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2a: Invalid user status → 400", False, "Admin login failed")
        
        # Get a user ID first
        resp = session.get(f"{API_BASE}/admin/users")
        if resp.status_code != 200:
            return log_test("Fix 2a: Invalid user status → 400", False, "Failed to get users")
        
        users = resp.json().get('users', [])
        if len(users) == 0:
            return log_test("Fix 2a: Invalid user status → 400", False, "No users found")
        
        user_id = users[0].get('id')
        
        # Try to set invalid status
        resp = session.post(f"{API_BASE}/admin/users/{user_id}/status", json={"status": "foo"})
        
        if resp.status_code != 400:
            return log_test("Fix 2a: Invalid user status → 400", False, f"Expected 400, got {resp.status_code}")
        
        return log_test("Fix 2a: Invalid user status → 400", True, f"Correctly returned 400 for invalid status 'foo'")
    
    except Exception as e:
        return log_test("Fix 2a: Invalid user status → 400", False, str(e))

def test_fix2_user_not_found():
    """Fix 2b: User not found should return 400"""
    print("\n=== Fix 2b: User Not Found Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2b: User not found → 400", False, "Admin login failed")
        
        # Try with non-existent UUID
        resp = session.post(f"{API_BASE}/admin/users/00000000-0000-0000-0000-000000000000/status", json={"status": "active"})
        
        if resp.status_code != 400:
            return log_test("Fix 2b: User not found → 400", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        error_msg = data.get('error', '')
        
        if 'not found' not in error_msg.lower():
            return log_test("Fix 2b: User not found → 400", False, f"Expected 'User not found' error, got: {error_msg}")
        
        return log_test("Fix 2b: User not found → 400", True, f"Correctly returned 400 with error: {error_msg}")
    
    except Exception as e:
        return log_test("Fix 2b: User not found → 400", False, str(e))

def test_fix2_promo_code_too_short():
    """Fix 2c: Promo code too short should return 400"""
    print("\n=== Fix 2c: Promo Code Too Short Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2c: Promo code too short → 400", False, "Admin login failed")
        
        # Try to create promo with code too short (< 3 chars)
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json={
            "code": "AB",
            "kind": "flat",
            "value": 10
        })
        
        if resp.status_code != 400:
            return log_test("Fix 2c: Promo code too short → 400", False, f"Expected 400, got {resp.status_code}")
        
        return log_test("Fix 2c: Promo code too short → 400", True, "Correctly returned 400 for code 'AB'")
    
    except Exception as e:
        return log_test("Fix 2c: Promo code too short → 400", False, str(e))

def test_fix2_promo_invalid_percent():
    """Fix 2d: Invalid percent value should return 400"""
    print("\n=== Fix 2d: Invalid Percent Value Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2d: Invalid percent → 400", False, "Admin login failed")
        
        # Try to create promo with percent > 100
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json={
            "code": "BADPCT",
            "kind": "percent",
            "value": 150
        })
        
        if resp.status_code != 400:
            return log_test("Fix 2d: Invalid percent → 400", False, f"Expected 400, got {resp.status_code}")
        
        return log_test("Fix 2d: Invalid percent → 400", True, "Correctly returned 400 for value 150")
    
    except Exception as e:
        return log_test("Fix 2d: Invalid percent → 400", False, str(e))

def test_fix2_promo_create_success():
    """Fix 2e: Valid promo creation should return 201"""
    print("\n=== Fix 2e: Valid Promo Creation Returns 201 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2e: Valid promo → 201", False, "Admin login failed")
        
        # Generate random code to avoid duplicates
        random_suffix = ''.join(random.choices(string.digits, k=4))
        code = f"TESTX-{random_suffix}"
        
        # Create valid promo
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json={
            "code": code,
            "kind": "flat",
            "value": 50,
            "minOrder": 500
        })
        
        if resp.status_code != 201:
            return log_test("Fix 2e: Valid promo → 201", False, f"Expected 201, got {resp.status_code}")
        
        # Store promo ID for duplicate test
        data = resp.json()
        global TEST_PROMO_CODE
        TEST_PROMO_CODE = code
        
        return log_test("Fix 2e: Valid promo → 201", True, f"Correctly returned 201 for code '{code}'")
    
    except Exception as e:
        return log_test("Fix 2e: Valid promo → 201", False, str(e))

def test_fix2_promo_duplicate():
    """Fix 2f: Duplicate promo code should return 400"""
    print("\n=== Fix 2f: Duplicate Promo Code Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2f: Duplicate promo → 400", False, "Admin login failed")
        
        if not TEST_PROMO_CODE:
            return log_test("Fix 2f: Duplicate promo → 400", False, "No promo code from previous test")
        
        # Try to create duplicate
        resp = session.post(f"{API_BASE}/admin/marketing/promos", json={
            "code": TEST_PROMO_CODE,
            "kind": "flat",
            "value": 50
        })
        
        if resp.status_code != 400:
            return log_test("Fix 2f: Duplicate promo → 400", False, f"Expected 400, got {resp.status_code}")
        
        return log_test("Fix 2f: Duplicate promo → 400", True, f"Correctly returned 400 for duplicate code '{TEST_PROMO_CODE}'")
    
    except Exception as e:
        return log_test("Fix 2f: Duplicate promo → 400", False, str(e))

def test_fix2_promo_toggle_not_found():
    """Fix 2g: Toggle non-existent promo should return 404"""
    print("\n=== Fix 2g: Toggle Non-existent Promo Returns 404 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2g: Toggle non-existent promo → 404", False, "Admin login failed")
        
        # Try to toggle non-existent promo
        resp = session.post(f"{API_BASE}/admin/marketing/promos/00000000-0000-0000-0000-000000000000/toggle")
        
        if resp.status_code != 404:
            return log_test("Fix 2g: Toggle non-existent promo → 404", False, f"Expected 404, got {resp.status_code}")
        
        return log_test("Fix 2g: Toggle non-existent promo → 404", True, "Correctly returned 404")
    
    except Exception as e:
        return log_test("Fix 2g: Toggle non-existent promo → 404", False, str(e))

def test_fix2_settings_negative_value():
    """Fix 2h: Negative settings value should return 400"""
    print("\n=== Fix 2h: Negative Settings Value Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2h: Negative settings value → 400", False, "Admin login failed")
        
        # Try to set negative commission
        resp = session.post(f"{API_BASE}/admin/settings", json={
            "platformCommissionPct": -5
        })
        
        if resp.status_code != 400:
            return log_test("Fix 2h: Negative settings value → 400", False, f"Expected 400, got {resp.status_code}")
        
        return log_test("Fix 2h: Negative settings value → 400", True, "Correctly returned 400 for negative value")
    
    except Exception as e:
        return log_test("Fix 2h: Negative settings value → 400", False, str(e))

def test_fix2_settings_empty_body():
    """Fix 2i: Empty settings body should return 400"""
    print("\n=== Fix 2i: Empty Settings Body Returns 400 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2i: Empty settings body → 400", False, "Admin login failed")
        
        # Try to update with empty body
        resp = session.post(f"{API_BASE}/admin/settings", json={})
        
        if resp.status_code != 400:
            return log_test("Fix 2i: Empty settings body → 400", False, f"Expected 400, got {resp.status_code}")
        
        return log_test("Fix 2i: Empty settings body → 400", True, "Correctly returned 400 for empty body")
    
    except Exception as e:
        return log_test("Fix 2i: Empty settings body → 400", False, str(e))

def test_fix2_settings_valid_update():
    """Fix 2j: Valid settings update should return 200"""
    print("\n=== Fix 2j: Valid Settings Update Returns 200 ===")
    
    try:
        session = admin_login()
        if not session:
            return log_test("Fix 2j: Valid settings update → 200", False, "Admin login failed")
        
        # Reset to default value
        resp = session.post(f"{API_BASE}/admin/settings", json={
            "platformCommissionPct": 10
        })
        
        if resp.status_code != 200:
            return log_test("Fix 2j: Valid settings update → 200", False, f"Expected 200, got {resp.status_code}")
        
        data = resp.json()
        if not data.get('ok'):
            return log_test("Fix 2j: Valid settings update → 200", False, f"Response ok: false")
        
        return log_test("Fix 2j: Valid settings update → 200", True, "Correctly returned 200 for valid update")
    
    except Exception as e:
        return log_test("Fix 2j: Valid settings update → 200", False, str(e))

# Global variable to store test data
TEST_PROMO_CODE = None

def main():
    """Run all tests"""
    print("=" * 80)
    print("Sprint 3.6 Backend Testing - Super Admin Panel Fixes Re-verification")
    print("=" * 80)
    
    results = []
    
    # Fix 1: Products endpoint includes computed pricing fields
    print("\n" + "=" * 80)
    print("FIX 1: Products Endpoint Includes Computed Pricing Fields")
    print("=" * 80)
    results.append(test_fix1_products_pricing_fields())
    
    # Fix 2: Validation errors return proper HTTP status codes
    print("\n" + "=" * 80)
    print("FIX 2: Validation Errors Return Proper HTTP Status Codes")
    print("=" * 80)
    results.append(test_fix2_user_status_invalid())
    results.append(test_fix2_user_not_found())
    results.append(test_fix2_promo_code_too_short())
    results.append(test_fix2_promo_invalid_percent())
    results.append(test_fix2_promo_create_success())
    results.append(test_fix2_promo_duplicate())
    results.append(test_fix2_promo_toggle_not_found())
    results.append(test_fix2_settings_negative_value())
    results.append(test_fix2_settings_empty_body())
    results.append(test_fix2_settings_valid_update())
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    passed = sum(results)
    total = len(results)
    print(f"Passed: {passed}/{total} ({passed*100//total}%)")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED - BOTH FIXES VERIFIED")
        sys.exit(0)
    else:
        print(f"\n❌ {total - passed} TEST(S) FAILED")
        sys.exit(1)

if __name__ == "__main__":
    main()
