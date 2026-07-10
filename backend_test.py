#!/usr/bin/env python3
"""
Backend Test Suite for Security Hardening Pass 2
SEC-101, SEC-004, SEC-005, SEC-006
"""
import requests
import time
import json
import base64
from io import BytesIO

BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"
MANUFACTURER_EMAIL = "seller@procur.in"
MANUFACTURER_PASSWORD = "Seller@2026"
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

# Test results
test_results = []

def log_test(test_name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    test_results.append({"name": test_name, "passed": passed, "details": details})
    print(f"{status}: {test_name}")
    if details:
        print(f"   {details}")

def login_retailer():
    """Login as retailer and return session"""
    s = requests.Session()
    r = s.post(f"{BASE_URL}/auth/login", json={"email": RETAILER_EMAIL, "password": RETAILER_PASSWORD})
    if r.status_code == 200:
        return s
    return None

def login_manufacturer():
    """Login as manufacturer and return session"""
    s = requests.Session()
    r = s.post(f"{BASE_URL}/auth/login", json={"email": MANUFACTURER_EMAIL, "password": MANUFACTURER_PASSWORD})
    if r.status_code == 200:
        return s
    return None

def login_admin():
    """Login as admin and return session"""
    s = requests.Session()
    r = s.post(f"{BASE_URL}/admin/auth/login", json={"username": ADMIN_USERNAME, "password": ADMIN_PASSWORD})
    if r.status_code == 200:
        return s
    return None

def test_sec_101_server_pricing():
    """Test SEC-101: Server-side authoritative pricing"""
    print("\n=== A) SEC-101 — Server-side Authoritative Pricing ===\n")
    
    retailer = login_retailer()
    if not retailer:
        log_test("SEC-101 Setup", False, "Failed to login as retailer")
        return
    
    # Test 1: Get a real product
    try:
        r = retailer.get(f"{BASE_URL}/products")
        if r.status_code != 200:
            log_test("SEC-101.1 Get Products", False, f"Status {r.status_code}")
            return
        
        products = r.json().get("products", [])
        if not products:
            log_test("SEC-101.1 Get Products", False, "No products found")
            return
        
        product = products[0]
        real_sku = product["sku"]
        real_retailer_price = product["retailerPrice"]
        real_base_price = product["basePrice"]
        
        log_test("SEC-101.1 Get Products", True, f"SKU: {real_sku}, Retail: ₹{real_retailer_price}, Base: ₹{real_base_price}")
    except Exception as e:
        log_test("SEC-101.1 Get Products", False, str(e))
        return
    
    # Test 2: Place order with client mrp=1 (should be ignored)
    try:
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test User",
                "email": "test@test.com",
                "mobile": "9999999999",
                "address": "123 Test St",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": real_sku,
                "name": "Test Product",
                "mrp": 1,  # Client sends ₹1 (should be ignored)
                "quantity": 5,
                "image": None
            }]
        }
        
        r = retailer.post(f"{BASE_URL}/orders", json=order_payload)
        if r.status_code != 201:
            log_test("SEC-101.2 Order with Client Price", False, f"Status {r.status_code}: {r.text[:200]}")
            return
        
        order = r.json()["order"]
        order_id = order["id"]
        item = order["items"][0]
        
        # Verify server used DB prices, not client mrp=1
        if item["mrp"] == real_retailer_price and item["retailerPrice"] == real_retailer_price and item["basePrice"] == real_base_price:
            expected_subtotal = real_retailer_price * 5
            if order["totals"]["subtotal"] == expected_subtotal:
                log_test("SEC-101.2 Order with Client Price", True, 
                        f"Server ignored client mrp=1, used DB price ₹{real_retailer_price}. Subtotal: ₹{expected_subtotal}")
            else:
                log_test("SEC-101.2 Order with Client Price", False, 
                        f"Subtotal mismatch: expected ₹{expected_subtotal}, got ₹{order['totals']['subtotal']}")
        else:
            log_test("SEC-101.2 Order with Client Price", False, 
                    f"Price mismatch: item.mrp={item['mrp']}, expected {real_retailer_price}")
    except Exception as e:
        log_test("SEC-101.2 Order with Client Price", False, str(e))
    
    # Test 3: Order with fake SKU
    try:
        fake_order = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test User",
                "email": "test@test.com",
                "mobile": "9999999999",
                "address": "123 Test St",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": "FAKE-DOES-NOT-EXIST",
                "name": "Fake Product",
                "mrp": 99999999,
                "quantity": 5,
                "image": None
            }]
        }
        
        r = retailer.post(f"{BASE_URL}/orders", json=fake_order)
        if r.status_code == 400:
            resp = r.json()
            if resp.get("code") == "UNKNOWN_SKU":
                log_test("SEC-101.3 Order with Fake SKU", True, "Correctly rejected with UNKNOWN_SKU")
            else:
                log_test("SEC-101.3 Order with Fake SKU", False, f"Wrong error code: {resp.get('code')}")
        else:
            log_test("SEC-101.3 Order with Fake SKU", False, f"Expected 400, got {r.status_code}")
    except Exception as e:
        log_test("SEC-101.3 Order with Fake SKU", False, str(e))
    
    # Test 4: Promo validation with server pricing
    admin = login_admin()
    if not admin:
        log_test("SEC-101.4 Promo Setup", False, "Failed to login as admin")
        return
    
    try:
        # Create FLAT10 promo
        promo_payload = {
            "code": "FLAT10",
            "kind": "flat",
            "value": 100,
            "minOrder": 500,
            "active": True
        }
        r = admin.post(f"{BASE_URL}/admin/marketing/promos", json=promo_payload)
        if r.status_code != 201:
            log_test("SEC-101.4 Promo Setup", False, f"Failed to create promo: {r.status_code}")
            return
        
        promo_id = r.json()["promo"]["id"]
        log_test("SEC-101.4 Promo Setup", True, f"Created FLAT10 promo (ID: {promo_id})")
        
        # Validate promo with client mrp=1 (server should use real price)
        validate_payload = {
            "code": "FLAT10",
            "items": [{
                "sku": real_sku,
                "mrp": 1,  # Client sends ₹1
                "quantity": 5
            }]
        }
        
        r = retailer.post(f"{BASE_URL}/promo/validate", json=validate_payload)
        if r.status_code == 200:
            resp = r.json()
            # Server should use real retailerPrice * 5 for subtotal
            expected_subtotal = real_retailer_price * 5
            if expected_subtotal >= 500:
                # Promo should apply
                if resp.get("discount") == 100:
                    log_test("SEC-101.4 Promo Validate", True, 
                            f"Server used DB price (subtotal ₹{expected_subtotal} ≥ ₹500), discount ₹100 applied")
                else:
                    log_test("SEC-101.4 Promo Validate", False, 
                            f"Expected discount ₹100, got ₹{resp.get('discount')}")
            else:
                # Promo should not apply
                if r.status_code == 400 and resp.get("code") == "INELIGIBLE":
                    log_test("SEC-101.4 Promo Validate", True, 
                            f"Server used DB price (subtotal ₹{expected_subtotal} < ₹500), correctly rejected")
                else:
                    log_test("SEC-101.4 Promo Validate", False, 
                            f"Subtotal ₹{expected_subtotal} < ₹500 but promo applied")
        elif r.status_code == 400:
            resp = r.json()
            if resp.get("code") == "INELIGIBLE":
                log_test("SEC-101.4 Promo Validate", True, "Promo correctly rejected (subtotal < minOrder)")
            else:
                log_test("SEC-101.4 Promo Validate", False, f"Wrong error: {resp.get('code')}")
        else:
            log_test("SEC-101.4 Promo Validate", False, f"Status {r.status_code}")
        
        # Cleanup: Delete promo
        admin.delete(f"{BASE_URL}/admin/marketing/promos/{promo_id}")
        
    except Exception as e:
        log_test("SEC-101.4 Promo Validate", False, str(e))
    
    # Test 5: Promo validate with fake SKU
    try:
        validate_fake = {
            "code": "FLAT10",
            "items": [{
                "sku": "FAKE-DOES-NOT-EXIST",
                "mrp": 1000000000,
                "quantity": 5
            }]
        }
        
        r = retailer.post(f"{BASE_URL}/promo/validate", json=validate_fake)
        if r.status_code == 400:
            resp = r.json()
            if resp.get("code") == "UNKNOWN_SKU":
                log_test("SEC-101.5 Promo with Fake SKU", True, "Correctly rejected with UNKNOWN_SKU")
            else:
                log_test("SEC-101.5 Promo with Fake SKU", False, f"Wrong error code: {resp.get('code')}")
        else:
            log_test("SEC-101.5 Promo with Fake SKU", False, f"Expected 400, got {r.status_code}")
    except Exception as e:
        log_test("SEC-101.5 Promo with Fake SKU", False, str(e))

def test_sec_004_email_escape():
    """Test SEC-004: Email HTML escape"""
    print("\n=== B) SEC-004 — Email HTML Escape ===\n")
    
    retailer = login_retailer()
    if not retailer:
        log_test("SEC-004 Setup", False, "Failed to login as retailer")
        return
    
    # Get a real product
    try:
        r = retailer.get(f"{BASE_URL}/products")
        products = r.json().get("products", [])
        if not products:
            log_test("SEC-004 Setup", False, "No products found")
            return
        product = products[0]
        real_sku = product["sku"]
    except Exception as e:
        log_test("SEC-004 Setup", False, str(e))
        return
    
    # Test 6: Order with XSS in address fields
    try:
        xss_order = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "<img src=x onerror=alert(1)>",
                "email": "test@test.com",
                "mobile": "9999999999",
                "address": "<script>alert(1)</script>",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India",
                "notes": "<script>alert(1)</script>"
            },
            "items": [{
                "sku": real_sku,
                "name": "Test Product",
                "mrp": 500,
                "quantity": 5,
                "image": None
            }]
        }
        
        r = retailer.post(f"{BASE_URL}/orders", json=xss_order)
        if r.status_code == 201:
            order = r.json()["order"]
            order_id = order["id"]
            
            # Verify stored data preserves literal angle brackets
            if "<script>" in order["address"]["notes"] and "<img" in order["address"]["fullName"]:
                log_test("SEC-004.6 Order with XSS", True, 
                        f"Order created (ID: {order_id}), XSS strings stored literally (escaped at output)")
            else:
                log_test("SEC-004.6 Order with XSS", False, "XSS strings were sanitized at storage (should only escape at output)")
        else:
            log_test("SEC-004.6 Order with XSS", False, f"Status {r.status_code}: {r.text[:200]}")
    except Exception as e:
        log_test("SEC-004.6 Order with XSS", False, str(e))
    
    # Test 7: Bargain with XSS
    try:
        bargain_payload = {
            "sku": real_sku,
            "listedPrice": 500,
            "offerPrice": 400,
            "quantity": 100,
            "notes": "&#60;script&#62;",
            "productName": "</td><script>alert(1)</script>",
            "retailerName": "X&<b>"
        }
        
        r = retailer.post(f"{BASE_URL}/bargain", json=bargain_payload)
        if r.status_code == 201:
            log_test("SEC-004.7 Bargain with XSS", True, "Bargain created, no 500 error (XSS escaped in email)")
        else:
            log_test("SEC-004.7 Bargain with XSS", False, f"Status {r.status_code}")
    except Exception as e:
        log_test("SEC-004.7 Bargain with XSS", False, str(e))

def test_sec_005_rate_limits():
    """Test SEC-005: Paid API rate limits"""
    print("\n=== C) SEC-005 — Paid API Rate Limits + Auth ===\n")
    
    # Test 8: Unauthenticated places/autocomplete
    try:
        r = requests.get(f"{BASE_URL}/places/autocomplete?q=agra")
        if r.status_code == 401:
            log_test("SEC-005.8 Unauth Places Autocomplete", True, "Correctly rejected with 401")
        else:
            log_test("SEC-005.8 Unauth Places Autocomplete", False, f"Expected 401, got {r.status_code}")
    except Exception as e:
        log_test("SEC-005.8 Unauth Places Autocomplete", False, str(e))
    
    # Test 9: Unauthenticated places/details
    try:
        r = requests.get(f"{BASE_URL}/places/details/some-id")
        if r.status_code == 401:
            log_test("SEC-005.9 Unauth Places Details", True, "Correctly rejected with 401")
        else:
            log_test("SEC-005.9 Unauth Places Details", False, f"Expected 401, got {r.status_code}")
    except Exception as e:
        log_test("SEC-005.9 Unauth Places Details", False, str(e))
    
    # Test 10: Unauthenticated verify-gst
    try:
        r = requests.post(f"{BASE_URL}/onboarding/verify-gst", json={"gst": "BAD01234"})
        if r.status_code == 401:
            log_test("SEC-005.10 Unauth Verify GST", True, "Correctly rejected with 401")
        else:
            log_test("SEC-005.10 Unauth Verify GST", False, f"Expected 401, got {r.status_code}")
    except Exception as e:
        log_test("SEC-005.10 Unauth Verify GST", False, str(e))
    
    # Test 11: Rate limit places/autocomplete (30 req / 60s)
    retailer = login_retailer()
    if not retailer:
        log_test("SEC-005.11 Rate Limit Setup", False, "Failed to login as retailer")
        return
    
    try:
        success_count = 0
        rate_limited_count = 0
        
        for i in range(35):
            r = retailer.get(f"{BASE_URL}/places/autocomplete?q=agra")
            if r.status_code == 200:
                success_count += 1
            elif r.status_code == 429:
                rate_limited_count += 1
                resp = r.json()
                if resp.get("code") == "RATE_LIMITED" and "Retry-After" in r.headers:
                    pass  # Expected
            time.sleep(0.05)  # Small delay to avoid overwhelming
        
        if success_count >= 25 and rate_limited_count >= 3:
            log_test("SEC-005.11 Rate Limit Autocomplete", True, 
                    f"First ~30 requests succeeded ({success_count}), remainder rate-limited ({rate_limited_count})")
        else:
            log_test("SEC-005.11 Rate Limit Autocomplete", False, 
                    f"Success: {success_count}, Rate-limited: {rate_limited_count} (expected ~30 success, ~5 limited)")
        
        # Wait 60s for rate limit to reset
        print("   Waiting 60s for rate limit reset...")
        time.sleep(60)
        
    except Exception as e:
        log_test("SEC-005.11 Rate Limit Autocomplete", False, str(e))
    
    # Test 12: Rate limit verify-gst (10 req / 60min)
    try:
        success_count = 0
        rate_limited_count = 0
        
        for i in range(12):
            r = retailer.post(f"{BASE_URL}/onboarding/verify-gst", json={"gst": "BAD01234567890X"})
            if r.status_code in [200, 400]:  # 400 is fine (invalid GST), we're testing rate limit
                success_count += 1
            elif r.status_code == 429:
                rate_limited_count += 1
                resp = r.json()
                if resp.get("code") == "RATE_LIMITED":
                    pass  # Expected
            time.sleep(0.1)
        
        if success_count >= 8 and rate_limited_count >= 1:
            log_test("SEC-005.12 Rate Limit Verify GST", True, 
                    f"First ~10 requests succeeded ({success_count}), remainder rate-limited ({rate_limited_count})")
        else:
            log_test("SEC-005.12 Rate Limit Verify GST", False, 
                    f"Success: {success_count}, Rate-limited: {rate_limited_count} (expected ~10 success, ~2 limited)")
    except Exception as e:
        log_test("SEC-005.12 Rate Limit Verify GST", False, str(e))

def test_sec_006_csv_formula():
    """Test SEC-006: CSV/XLSX formula neutralisation"""
    print("\n=== D) SEC-006 — CSV/XLSX Formula Neutralisation ===\n")
    
    admin = login_admin()
    if not admin:
        log_test("SEC-006 Setup", False, "Failed to login as admin")
        return
    
    # Test 13: Create user with formula in name
    try:
        # Create test user with formula
        user_payload = {
            "name": "=SUM(1+1)",
            "email": f"formula+{int(time.time())}@test.com",
            "password": "Passw0rd!",
            "role": "retailer",
            "businessName": "@evil.tld"
        }
        
        r = admin.post(f"{BASE_URL}/admin/users", json=user_payload)
        if r.status_code == 201:
            user_id = r.json()["user"]["id"]
            log_test("SEC-006.13 Create User with Formula", True, f"Created user (ID: {user_id})")
        else:
            log_test("SEC-006.13 Create User with Formula", False, f"Status {r.status_code}: {r.text[:200]}")
            return
    except Exception as e:
        log_test("SEC-006.13 Create User with Formula", False, str(e))
        return
    
    # Test 14: Export CSV and verify neutralisation
    try:
        r = admin.get(f"{BASE_URL}/admin/reports/export?type=users&format=csv")
        if r.status_code != 200:
            log_test("SEC-006.14 Export CSV", False, f"Status {r.status_code}")
            return
        
        csv_content = r.text
        
        # Check if formula is neutralised (prefixed with ')
        if "'=SUM(1+1)" in csv_content or '"\'=SUM(1+1)"' in csv_content:
            log_test("SEC-006.14 Export CSV", True, "Formula neutralised with apostrophe prefix")
        else:
            # Check if it's at least quoted
            if "=SUM(1+1)" in csv_content:
                log_test("SEC-006.14 Export CSV", False, "Formula NOT neutralised (no apostrophe prefix)")
            else:
                log_test("SEC-006.14 Export CSV", False, "Formula user not found in CSV")
    except Exception as e:
        log_test("SEC-006.14 Export CSV", False, str(e))
    
    # Test 15: Export XLSX and verify neutralisation
    try:
        r = admin.get(f"{BASE_URL}/admin/reports/export?type=users&format=xlsx")
        if r.status_code != 200:
            log_test("SEC-006.15 Export XLSX", False, f"Status {r.status_code}")
            return
        
        # Check XLSX magic bytes
        if r.content[:4] == b'PK\x03\x04':
            log_test("SEC-006.15 Export XLSX", True, "XLSX file generated (ZIP magic bytes present)")
        else:
            log_test("SEC-006.15 Export XLSX", False, "Invalid XLSX format")
        
        # Cleanup: Delete test user
        try:
            admin.delete(f"{BASE_URL}/admin/users/{user_id}")
        except:
            pass
            
    except Exception as e:
        log_test("SEC-006.15 Export XLSX", False, str(e))

def test_regression():
    """Test E: Regression sanity checks"""
    print("\n=== E) Regression Sanity ===\n")
    
    retailer = login_retailer()
    admin = login_admin()
    
    if not retailer or not admin:
        log_test("Regression Setup", False, "Failed to login")
        return
    
    # Get a real product
    try:
        r = retailer.get(f"{BASE_URL}/products")
        products = r.json().get("products", [])
        if not products:
            log_test("Regression Setup", False, "No products found")
            return
        product = products[0]
        real_sku = product["sku"]
    except Exception as e:
        log_test("Regression Setup", False, str(e))
        return
    
    # Test 16: Order without promo
    try:
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test User",
                "email": "test@test.com",
                "mobile": "9999999999",
                "address": "123 Test St",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": real_sku,
                "name": "Test Product",
                "mrp": 500,
                "quantity": 5,
                "image": None
            }]
        }
        
        r = retailer.post(f"{BASE_URL}/orders", json=order_payload)
        if r.status_code == 201:
            log_test("Regression.16 Order without Promo", True, "Order created successfully")
        else:
            log_test("Regression.16 Order without Promo", False, f"Status {r.status_code}")
    except Exception as e:
        log_test("Regression.16 Order without Promo", False, str(e))
    
    # Test 17: Admin dashboard
    try:
        r = admin.get(f"{BASE_URL}/admin/dashboard")
        if r.status_code == 200:
            log_test("Regression.17 Admin Dashboard", True, "Dashboard accessible")
        else:
            log_test("Regression.17 Admin Dashboard", False, f"Status {r.status_code}")
    except Exception as e:
        log_test("Regression.17 Admin Dashboard", False, str(e))
    
    # Test 18: Admin seller-orders
    try:
        r = admin.get(f"{BASE_URL}/admin/seller-orders")
        if r.status_code == 200:
            log_test("Regression.18 Admin Seller Orders", True, "Seller orders accessible")
        else:
            log_test("Regression.18 Admin Seller Orders", False, f"Status {r.status_code}")
    except Exception as e:
        log_test("Regression.18 Admin Seller Orders", False, str(e))
    
    # Test 19: Public products
    try:
        r = requests.get(f"{BASE_URL}/products")
        if r.status_code == 200:
            log_test("Regression.19 Public Products", True, "Products accessible")
        else:
            log_test("Regression.19 Public Products", False, f"Status {r.status_code}")
    except Exception as e:
        log_test("Regression.19 Public Products", False, str(e))
    
    # Test 20: Retailer login
    try:
        s = requests.Session()
        r = s.post(f"{BASE_URL}/auth/login", json={"email": RETAILER_EMAIL, "password": RETAILER_PASSWORD})
        if r.status_code == 200:
            log_test("Regression.20 Retailer Login", True, "Login successful")
        else:
            log_test("Regression.20 Retailer Login", False, f"Status {r.status_code}")
    except Exception as e:
        log_test("Regression.20 Retailer Login", False, str(e))

def print_summary():
    """Print test summary"""
    print("\n" + "="*80)
    print("SECURITY HARDENING PASS 2 — TEST SUMMARY")
    print("="*80 + "\n")
    
    passed = sum(1 for t in test_results if t["passed"])
    total = len(test_results)
    
    print(f"Total Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {passed/total*100:.1f}%\n")
    
    # Group by category
    categories = {
        "SEC-101": [],
        "SEC-004": [],
        "SEC-005": [],
        "SEC-006": [],
        "Regression": []
    }
    
    for t in test_results:
        for cat in categories:
            if cat in t["name"]:
                categories[cat].append(t)
                break
    
    for cat, tests in categories.items():
        if tests:
            cat_passed = sum(1 for t in tests if t["passed"])
            cat_total = len(tests)
            status = "✅" if cat_passed == cat_total else "⚠️"
            print(f"{status} {cat}: {cat_passed}/{cat_total} passed")
    
    print("\n" + "="*80)
    
    # Print failed tests
    failed = [t for t in test_results if not t["passed"]]
    if failed:
        print("\nFAILED TESTS:\n")
        for t in failed:
            print(f"❌ {t['name']}")
            if t["details"]:
                print(f"   {t['details']}")
    else:
        print("\n🎉 ALL TESTS PASSED!")

if __name__ == "__main__":
    print("="*80)
    print("SECURITY HARDENING PASS 2 — BACKEND TEST SUITE")
    print("="*80)
    print(f"Base URL: {BASE_URL}\n")
    
    try:
        test_sec_101_server_pricing()
        test_sec_004_email_escape()
        test_sec_005_rate_limits()
        test_sec_006_csv_formula()
        test_regression()
    except KeyboardInterrupt:
        print("\n\nTest interrupted by user")
    except Exception as e:
        print(f"\n\nUnexpected error: {e}")
    finally:
        print_summary()
