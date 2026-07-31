#!/usr/bin/env python3
"""
MongoDB Connection Refactor Smoke Test
=======================================
Tests all high-traffic endpoints after the centralised MongoDB helper refactor.
Focus: auth, products, orders, storefront, admin endpoints + concurrent load.
"""
import os
import sys
import requests
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
SUPER_ADMIN = {"username": "stupidsid", "password": "NYE@2022"}
RETAILER = {"email": "demo@procur.in", "password": "Demo@2026"}
MANUFACTURER = {"email": "seller@procur.in", "password": "Seller@2026"}

# Test results
results = []

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    results.append({"name": name, "passed": passed, "details": details})
    print(f"{status} | {name}")
    if details:
        print(f"    {details}")

def test_auth_flows():
    """Test 1: Auth flows for all roles"""
    print("\n" + "="*80)
    print("TEST 1: AUTH FLOWS")
    print("="*80)
    
    # 1a) Retailer login
    try:
        session_retailer = requests.Session()
        resp = session_retailer.post(f"{API_BASE}/auth/login", json=RETAILER, timeout=10)
        if resp.status_code == 200 and resp.json().get('ok'):
            cookies = session_retailer.cookies.get_dict()
            has_cookies = 'procur_at' in cookies or 'procur_rt' in cookies
            log_test("POST /api/auth/login (retailer)", 
                    has_cookies, 
                    f"Status: {resp.status_code}, Cookies: {list(cookies.keys())}")
        else:
            log_test("POST /api/auth/login (retailer)", False, 
                    f"Status: {resp.status_code}, Body: {resp.text[:200]}")
            return None, None, None
    except Exception as e:
        log_test("POST /api/auth/login (retailer)", False, f"Exception: {e}")
        return None, None, None
    
    # 1b) Manufacturer login
    try:
        session_manufacturer = requests.Session()
        resp = session_manufacturer.post(f"{API_BASE}/auth/login", json=MANUFACTURER, timeout=10)
        if resp.status_code == 200 and resp.json().get('ok'):
            log_test("POST /api/auth/login (manufacturer)", True, f"Status: {resp.status_code}")
        else:
            log_test("POST /api/auth/login (manufacturer)", False, 
                    f"Status: {resp.status_code}, Body: {resp.text[:200]}")
            return session_retailer, None, None
    except Exception as e:
        log_test("POST /api/auth/login (manufacturer)", False, f"Exception: {e}")
        return session_retailer, None, None
    
    # 1c) Super admin login (username-based)
    try:
        session_admin = requests.Session()
        resp = session_admin.post(f"{API_BASE}/admin/auth/login", json=SUPER_ADMIN, timeout=10)
        if resp.status_code == 200 and resp.json().get('ok'):
            log_test("POST /api/admin/auth/login (super admin)", True, f"Status: {resp.status_code}")
        else:
            log_test("POST /api/admin/auth/login (super admin)", False, 
                    f"Status: {resp.status_code}, Body: {resp.text[:200]}")
            return session_retailer, session_manufacturer, None
    except Exception as e:
        log_test("POST /api/admin/auth/login (super admin)", False, f"Exception: {e}")
        return session_retailer, session_manufacturer, None
    
    # 1d) GET /api/auth/me for retailer
    try:
        resp = session_retailer.get(f"{API_BASE}/auth/me", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            role = data.get('user', {}).get('role')
            log_test("GET /api/auth/me (retailer)", 
                    role == 'retailer', 
                    f"Status: {resp.status_code}, Role: {role}")
        else:
            log_test("GET /api/auth/me (retailer)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/auth/me (retailer)", False, f"Exception: {e}")
    
    # 1e) GET /api/auth/me for manufacturer
    try:
        resp = session_manufacturer.get(f"{API_BASE}/auth/me", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            role = data.get('user', {}).get('role')
            log_test("GET /api/auth/me (manufacturer)", 
                    role == 'manufacturer', 
                    f"Status: {resp.status_code}, Role: {role}")
        else:
            log_test("GET /api/auth/me (manufacturer)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/auth/me (manufacturer)", False, f"Exception: {e}")
    
    # 1f) GET /api/auth/me for admin
    try:
        resp = session_admin.get(f"{API_BASE}/auth/me", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            role = data.get('user', {}).get('role')
            log_test("GET /api/auth/me (admin)", 
                    role == 'admin', 
                    f"Status: {resp.status_code}, Role: {role}")
        else:
            log_test("GET /api/auth/me (admin)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/auth/me (admin)", False, f"Exception: {e}")
    
    # 1g) POST /api/auth/logout
    try:
        resp = session_retailer.post(f"{API_BASE}/auth/logout", timeout=10)
        log_test("POST /api/auth/logout", 
                resp.status_code == 200, 
                f"Status: {resp.status_code}")
    except Exception as e:
        log_test("POST /api/auth/logout", False, f"Exception: {e}")
    
    return session_retailer, session_manufacturer, session_admin

def test_product_endpoints(session_manufacturer):
    """Test 2: Product endpoints"""
    print("\n" + "="*80)
    print("TEST 2: PRODUCT ENDPOINTS")
    print("="*80)
    
    # 2a) GET /api/products (anonymous) with scope=catalog
    try:
        resp = requests.get(f"{API_BASE}/products", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            products = data.get('products', [])
            log_test("GET /api/products (anonymous)", 
                    True, 
                    f"Status: {resp.status_code}, Products: {len(products)}, Scope: catalog")
        else:
            log_test("GET /api/products (anonymous)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/products (anonymous)", False, f"Exception: {e}")
    
    # 2b) GET /api/products (manufacturer) with scope=own
    try:
        resp = session_manufacturer.get(f"{API_BASE}/products", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            products = data.get('products', [])
            log_test("GET /api/products (manufacturer)", 
                    True, 
                    f"Status: {resp.status_code}, Products: {len(products)}")
        else:
            log_test("GET /api/products (manufacturer)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/products (manufacturer)", False, f"Exception: {e}")
    
    # 2c) GET /api/products/mine (manufacturer)
    try:
        resp = session_manufacturer.get(f"{API_BASE}/products/mine", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            products = data.get('products', [])
            log_test("GET /api/products/mine (manufacturer)", 
                    True, 
                    f"Status: {resp.status_code}, Products: {len(products)}")
        else:
            log_test("GET /api/products/mine (manufacturer)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/products/mine (manufacturer)", False, f"Exception: {e}")

def test_storefront_endpoints(session_manufacturer):
    """Test 3: Storefront endpoints"""
    print("\n" + "="*80)
    print("TEST 3: STOREFRONT ENDPOINTS")
    print("="*80)
    
    # 3a) GET /api/store/nike-india-1785514339 (anonymous)
    try:
        resp = requests.get(f"{API_BASE}/store/nike-india-1785514339", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            can_see_price = data.get('canSeePrice', True)
            products = data.get('products', [])
            has_mrp = any('mrp' in p for p in products)
            log_test("GET /api/store/nike-india-1785514339 (anonymous)", 
                    can_see_price == False and not has_mrp, 
                    f"Status: {resp.status_code}, canSeePrice: {can_see_price}, Products: {len(products)}, Has MRP: {has_mrp}")
        else:
            log_test("GET /api/store/nike-india-1785514339 (anonymous)", False, 
                    f"Status: {resp.status_code}, Body: {resp.text[:200]}")
    except Exception as e:
        log_test("GET /api/store/nike-india-1785514339 (anonymous)", False, f"Exception: {e}")
    
    # 3b) GET /api/seller/storefront (manufacturer)
    try:
        resp = session_manufacturer.get(f"{API_BASE}/seller/storefront", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            has_branding = 'branding' in data
            log_test("GET /api/seller/storefront (manufacturer)", 
                    has_branding, 
                    f"Status: {resp.status_code}, Has branding: {has_branding}")
        else:
            log_test("GET /api/seller/storefront (manufacturer)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/seller/storefront (manufacturer)", False, f"Exception: {e}")
    
    # 3c) POST /api/seller/storefront (manufacturer) - update tagline
    try:
        ts = int(time.time())
        resp = session_manufacturer.post(f"{API_BASE}/seller/storefront", 
                                        json={"tagline": f"smoke test {ts}"}, 
                                        timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            log_test("POST /api/seller/storefront (manufacturer)", 
                    data.get('ok') == True, 
                    f"Status: {resp.status_code}, OK: {data.get('ok')}")
        else:
            log_test("POST /api/seller/storefront (manufacturer)", False, 
                    f"Status: {resp.status_code}, Body: {resp.text[:200]}")
    except Exception as e:
        log_test("POST /api/seller/storefront (manufacturer)", False, f"Exception: {e}")

def test_orders_payouts(session_manufacturer):
    """Test 4: Orders and Payouts"""
    print("\n" + "="*80)
    print("TEST 4: ORDERS & PAYOUTS")
    print("="*80)
    
    # 4a) GET /api/seller/orders (manufacturer)
    try:
        resp = session_manufacturer.get(f"{API_BASE}/seller/orders", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            orders = data.get('orders', [])
            log_test("GET /api/seller/orders (manufacturer)", 
                    True, 
                    f"Status: {resp.status_code}, Orders: {len(orders)}")
        else:
            log_test("GET /api/seller/orders (manufacturer)", False, f"Status: {resp.status_code}")
    except Exception as e:
        log_test("GET /api/seller/orders (manufacturer)", False, f"Exception: {e}")

def test_admin_backfill(session_admin):
    """Test 5: Admin fee backfill preview (regression test)"""
    print("\n" + "="*80)
    print("TEST 5: ADMIN FEE BACKFILL PREVIEW")
    print("="*80)
    
    # 5a) GET /api/admin/backfill-order-fees (admin)
    try:
        resp = session_admin.get(f"{API_BASE}/admin/backfill-order-fees", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            has_summary = 'summary' in data or 'ok' in data
            log_test("GET /api/admin/backfill-order-fees (admin)", 
                    has_summary, 
                    f"Status: {resp.status_code}, Has summary: {has_summary}")
        else:
            log_test("GET /api/admin/backfill-order-fees (admin)", False, 
                    f"Status: {resp.status_code}, Body: {resp.text[:200]}")
    except Exception as e:
        log_test("GET /api/admin/backfill-order-fees (admin)", False, f"Exception: {e}")

def test_concurrent_load():
    """Test 6: Concurrent load test (stresses the connection helper)"""
    print("\n" + "="*80)
    print("TEST 6: CONCURRENT LOAD TEST")
    print("="*80)
    
    # 6a) 20 concurrent GET /api/products (anonymous)
    def fetch_products_anon():
        try:
            resp = requests.get(f"{API_BASE}/products", timeout=15)
            return resp.status_code == 200
        except Exception:
            return False
    
    print("Firing 20 concurrent GET /api/products (anonymous)...")
    start = time.time()
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = [executor.submit(fetch_products_anon) for _ in range(20)]
        results_anon = [f.result() for f in as_completed(futures)]
    elapsed = time.time() - start
    
    success_count = sum(results_anon)
    log_test("20 concurrent GET /api/products (anonymous)", 
            success_count == 20, 
            f"Success: {success_count}/20, Time: {elapsed:.2f}s")
    
    # 6b) 20 concurrent GET /api/seller/storefront (manufacturer)
    session_mfr = requests.Session()
    session_mfr.post(f"{API_BASE}/auth/login", json=MANUFACTURER, timeout=10)
    
    def fetch_storefront_mfr():
        try:
            resp = session_mfr.get(f"{API_BASE}/seller/storefront", timeout=15)
            return resp.status_code == 200
        except Exception:
            return False
    
    print("Firing 20 concurrent GET /api/seller/storefront (manufacturer)...")
    start = time.time()
    with ThreadPoolExecutor(max_workers=20) as executor:
        futures = [executor.submit(fetch_storefront_mfr) for _ in range(20)]
        results_mfr = [f.result() for f in as_completed(futures)]
    elapsed = time.time() - start
    
    success_count = sum(results_mfr)
    log_test("20 concurrent GET /api/seller/storefront (manufacturer)", 
            success_count == 20, 
            f"Success: {success_count}/20, Time: {elapsed:.2f}s")

def main():
    """Run all smoke tests"""
    print("\n" + "="*80)
    print("MONGODB CONNECTION REFACTOR SMOKE TEST")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # Test 1: Auth flows
    session_retailer, session_manufacturer, session_admin = test_auth_flows()
    
    if not session_manufacturer:
        print("\n❌ CRITICAL: Manufacturer session failed. Aborting remaining tests.")
        return
    
    # Test 2: Product endpoints
    test_product_endpoints(session_manufacturer)
    
    # Test 3: Storefront endpoints
    test_storefront_endpoints(session_manufacturer)
    
    # Test 4: Orders & Payouts
    test_orders_payouts(session_manufacturer)
    
    # Test 5: Admin backfill (if admin session available)
    if session_admin:
        test_admin_backfill(session_admin)
    else:
        print("\n⚠️  Skipping admin tests (admin session unavailable)")
    
    # Test 6: Concurrent load test
    test_concurrent_load()
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    total = len(results)
    passed = sum(1 for r in results if r['passed'])
    failed = total - passed
    
    print(f"Total:  {total}")
    print(f"Passed: {passed} ✅")
    print(f"Failed: {failed} ❌")
    print(f"Success Rate: {(passed/total*100):.1f}%")
    
    if failed > 0:
        print("\nFailed Tests:")
        for r in results:
            if not r['passed']:
                print(f"  ❌ {r['name']}")
                if r['details']:
                    print(f"     {r['details']}")
    
    print("\n" + "="*80)
    print(f"Completed: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*80)
    
    # Check for MongoNetworkError in any response
    print("\n🔍 Checking for MongoNetworkError mentions...")
    mongo_errors = [r for r in results if 'MongoNetworkError' in r.get('details', '')]
    if mongo_errors:
        print(f"⚠️  Found {len(mongo_errors)} responses mentioning MongoNetworkError")
        for r in mongo_errors:
            print(f"  - {r['name']}: {r['details']}")
    else:
        print("✅ No MongoNetworkError found in any response")
    
    return 0 if failed == 0 else 1

if __name__ == '__main__':
    sys.exit(main())
