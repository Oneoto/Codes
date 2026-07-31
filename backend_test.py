#!/usr/bin/env python3
"""
Backend test for Manufacturer Privacy Guard on GET /api/products
Tests that manufacturers cannot see other manufacturers' catalogues.
"""

import requests
import json
import time
from datetime import datetime

# Load base URL from .env
def get_base_url():
    with open('/app/.env', 'r') as f:
        for line in f:
            if line.startswith('NEXT_PUBLIC_BASE_URL='):
                return line.split('=', 1)[1].strip() + '/api'
    return 'http://localhost:3000/api'

BASE_URL = get_base_url()
print(f"🔗 Base URL: {BASE_URL}\n")

# Test credentials
ADMIN_CREDS = {"username": "stupidsid", "password": "NYE@2022"}
RETAILER_CREDS = {"email": "demo@procur.in", "password": "Demo@2026"}
MANUFACTURER_A_CREDS = {"email": "seller@procur.in", "password": "Seller@2026"}

# Test results
results = []

def log_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    results.append({"name": name, "passed": passed, "details": details})
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def admin_login():
    """Login as admin and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/admin/auth/login", json=ADMIN_CREDS)
    if resp.status_code == 200:
        return session
    return None

def retailer_login():
    """Login as retailer and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/auth/login", json=RETAILER_CREDS)
    if resp.status_code == 200:
        return session
    return None

def manufacturer_login(email, password):
    """Login as manufacturer and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/auth/login", json={"email": email, "password": password})
    if resp.status_code == 200:
        data = resp.json()
        user_id = data.get('user', {}).get('id')
        return session, user_id
    return None, None

def register_manufacturer(name, email, password, mobile):
    """Register a new manufacturer"""
    payload = {
        "role": "manufacturer",
        "name": name,
        "businessName": name,
        "email": email,
        "mobile": mobile,
        "password": password
    }
    resp = requests.post(f"{BASE_URL}/auth/register", json=payload)
    if resp.status_code not in [200, 201]:
        print(f"   Registration failed: {resp.status_code} - {resp.text}")
    return resp.status_code in [200, 201]

def create_product(session, name, sku):
    """Create a product as manufacturer"""
    payload = {
        "name": name,
        "category": "Sneakers",
        "gender": "Men",
        "mrp": 500,
        "material": "Canvas",
        "description": "Test product for privacy guard testing",
        "colors": ["Blue"],
        "sizes": ["9"],
        "sku": sku
    }
    resp = session.post(f"{BASE_URL}/products", json=payload)
    if resp.status_code == 201:
        return resp.json().get('product', {}).get('id')
    return None

print("=" * 80)
print("MANUFACTURER PRIVACY GUARD TEST SUITE")
print("=" * 80)
print()

# ============================================================================
# A) Anonymous GET /api/products
# ============================================================================
print("A) Testing Anonymous GET /api/products")
print("-" * 80)
try:
    resp = requests.get(f"{BASE_URL}/products")
    data = resp.json()
    
    passed = (
        resp.status_code == 200 and
        data.get('ok') == True and
        data.get('scope') == 'catalog' and
        isinstance(data.get('products'), list) and
        len(data.get('products', [])) > 0
    )
    
    # Check that products have positive mrp (retailer-marked-up prices)
    products = data.get('products', [])
    all_positive_mrp = all(p.get('mrp', 0) > 0 for p in products)
    
    anon_product_count = len(products)
    
    if passed and all_positive_mrp:
        log_test(
            "Anonymous GET /api/products",
            True,
            f"scope='catalog', {anon_product_count} products, all have positive mrp"
        )
    else:
        log_test(
            "Anonymous GET /api/products",
            False,
            f"Expected scope='catalog' with products. Got: {data}"
        )
except Exception as e:
    log_test("Anonymous GET /api/products", False, f"Exception: {str(e)}")

# ============================================================================
# B) Retailer session GET /api/products
# ============================================================================
print("B) Testing Retailer session GET /api/products")
print("-" * 80)
try:
    retailer_session = retailer_login()
    if not retailer_session:
        log_test("Retailer login", False, "Failed to login as retailer")
    else:
        log_test("Retailer login", True, "Successfully logged in as demo@procur.in")
        
        resp = retailer_session.get(f"{BASE_URL}/products")
        data = resp.json()
        
        passed = (
            resp.status_code == 200 and
            data.get('ok') == True and
            data.get('scope') == 'catalog' and
            len(data.get('products', [])) == anon_product_count
        )
        
        if passed:
            log_test(
                "Retailer GET /api/products",
                True,
                f"scope='catalog', same product count as anonymous ({anon_product_count})"
            )
        else:
            log_test(
                "Retailer GET /api/products",
                False,
                f"Expected scope='catalog' with {anon_product_count} products. Got: {data.get('scope')}, {len(data.get('products', []))} products"
            )
except Exception as e:
    log_test("Retailer GET /api/products", False, f"Exception: {str(e)}")

# ============================================================================
# C) Admin session GET /api/products
# ============================================================================
print("C) Testing Admin session GET /api/products")
print("-" * 80)
try:
    admin_session = admin_login()
    if not admin_session:
        log_test("Admin login", False, "Failed to login as admin")
    else:
        log_test("Admin login", True, "Successfully logged in as stupidsid")
        
        resp = admin_session.get(f"{BASE_URL}/products")
        data = resp.json()
        
        passed = (
            resp.status_code == 200 and
            data.get('ok') == True and
            data.get('scope') == 'catalog'
        )
        
        if passed:
            log_test(
                "Admin GET /api/products",
                True,
                f"scope='catalog', {len(data.get('products', []))} products"
            )
        else:
            log_test(
                "Admin GET /api/products",
                False,
                f"Expected scope='catalog'. Got: {data}"
            )
except Exception as e:
    log_test("Admin GET /api/products", False, f"Exception: {str(e)}")

# ============================================================================
# D) Manufacturer session GET /api/products
# ============================================================================
print("D) Testing Manufacturer session GET /api/products")
print("-" * 80)
try:
    mfr_a_session, mfr_a_user_id = manufacturer_login(
        MANUFACTURER_A_CREDS['email'],
        MANUFACTURER_A_CREDS['password']
    )
    
    if not mfr_a_session:
        log_test("Manufacturer A login", False, "Failed to login as seller@procur.in")
    else:
        log_test("Manufacturer A login", True, f"Successfully logged in as seller@procur.in (userId: {mfr_a_user_id})")
        
        resp = mfr_a_session.get(f"{BASE_URL}/products")
        data = resp.json()
        
        passed = (
            resp.status_code == 200 and
            data.get('ok') == True and
            data.get('scope') == 'own'
        )
        
        products = data.get('products', [])
        
        # Check that all products belong to this manufacturer
        all_owned = True
        for p in products:
            created_by = p.get('createdBy') or p.get('manufacturer', {}).get('id')
            if created_by != mfr_a_user_id:
                all_owned = False
                break
        
        if passed and all_owned:
            log_test(
                "Manufacturer A GET /api/products",
                True,
                f"scope='own', {len(products)} products, all owned by manufacturer A"
            )
        else:
            log_test(
                "Manufacturer A GET /api/products",
                False,
                f"Expected scope='own' with only owned products. Got scope='{data.get('scope')}', all_owned={all_owned}"
            )
except Exception as e:
    log_test("Manufacturer A GET /api/products", False, f"Exception: {str(e)}")

# ============================================================================
# E) Two-manufacturer isolation test (CRITICAL)
# ============================================================================
print("E) Testing Two-manufacturer isolation (CRITICAL)")
print("-" * 80)

timestamp = int(time.time())
mfr_b_email = f"testmfrb-{timestamp}@procur.in"
mfr_b_mobile = f"9{str(timestamp)[-9:]}"
mfr_b_password = "TestB@2026"
mfr_b_name = "Test MFR B"

try:
    # Register manufacturer B
    print(f"   Registering manufacturer B: {mfr_b_email}")
    registered = register_manufacturer(mfr_b_name, mfr_b_email, mfr_b_password, mfr_b_mobile)
    
    if not registered:
        log_test("Register Manufacturer B", False, "Failed to register new manufacturer")
    else:
        log_test("Register Manufacturer B", True, f"Successfully registered {mfr_b_email}")
        
        # Login as manufacturer B
        mfr_b_session, mfr_b_user_id = manufacturer_login(mfr_b_email, mfr_b_password)
        
        if not mfr_b_session:
            log_test("Manufacturer B login", False, "Failed to login as new manufacturer")
        else:
            log_test("Manufacturer B login", True, f"Successfully logged in as {mfr_b_email} (userId: {mfr_b_user_id})")
            
            # Create a product as manufacturer B
            mfr_b_product_name = f"MFR-B Test Sneaker {timestamp}"
            mfr_b_sku = f"TEST-B-{timestamp}"
            
            print(f"   Creating product: {mfr_b_product_name}")
            mfr_b_product_id = create_product(mfr_b_session, mfr_b_product_name, mfr_b_sku)
            
            if not mfr_b_product_id:
                log_test("Create product as Manufacturer B", False, "Failed to create product")
            else:
                log_test("Create product as Manufacturer B", True, f"Created product: {mfr_b_product_name} (ID: {mfr_b_product_id})")
                
                # Verify manufacturer B can see their own product in /api/products/mine
                resp = mfr_b_session.get(f"{BASE_URL}/products/mine")
                data = resp.json()
                mfr_b_products = data.get('products', [])
                mfr_b_product_found = any(p.get('id') == mfr_b_product_id for p in mfr_b_products)
                
                if mfr_b_product_found:
                    log_test(
                        "Manufacturer B GET /api/products/mine includes new product",
                        True,
                        f"Found product {mfr_b_product_id} in /api/products/mine"
                    )
                else:
                    log_test(
                        "Manufacturer B GET /api/products/mine includes new product",
                        False,
                        f"Product {mfr_b_product_id} not found in /api/products/mine"
                    )
                
                # Now login as manufacturer A (seller@procur.in) and verify they DON'T see MFR-B's product
                print(f"   Logging in as Manufacturer A (seller@procur.in) to verify isolation")
                mfr_a_session_fresh, mfr_a_user_id_fresh = manufacturer_login(
                    MANUFACTURER_A_CREDS['email'],
                    MANUFACTURER_A_CREDS['password']
                )
                
                if not mfr_a_session_fresh:
                    log_test("Manufacturer A fresh login", False, "Failed to login as seller@procur.in")
                else:
                    resp = mfr_a_session_fresh.get(f"{BASE_URL}/products")
                    data = resp.json()
                    
                    # Check scope is 'own'
                    scope_correct = data.get('scope') == 'own'
                    
                    # Check that MFR-B's product is NOT in the list
                    products = data.get('products', [])
                    mfr_b_product_leaked = any(
                        p.get('id') == mfr_b_product_id or 
                        p.get('name') == mfr_b_product_name or
                        p.get('sku') == mfr_b_sku
                        for p in products
                    )
                    
                    # Check that all products belong to manufacturer A
                    all_owned_by_a = all(
                        (p.get('createdBy') or p.get('manufacturer', {}).get('id')) == mfr_a_user_id_fresh
                        for p in products
                    )
                    
                    if scope_correct and not mfr_b_product_leaked and all_owned_by_a:
                        log_test(
                            "Manufacturer A CANNOT see Manufacturer B's product (CRITICAL)",
                            True,
                            f"scope='own', MFR-B product NOT in list, all {len(products)} products owned by MFR-A"
                        )
                    else:
                        log_test(
                            "Manufacturer A CANNOT see Manufacturer B's product (CRITICAL)",
                            False,
                            f"PRIVACY LEAK! scope={data.get('scope')}, mfr_b_leaked={mfr_b_product_leaked}, all_owned_by_a={all_owned_by_a}"
                        )
                
                # ============================================================================
                # F) Retailer still sees BOTH manufacturers' products
                # ============================================================================
                print("F) Testing Retailer still sees BOTH manufacturers' products")
                print("-" * 80)
                
                retailer_session_fresh = retailer_login()
                if not retailer_session_fresh:
                    log_test("Retailer fresh login", False, "Failed to login as retailer")
                else:
                    resp = retailer_session_fresh.get(f"{BASE_URL}/products")
                    data = resp.json()
                    
                    scope_correct = data.get('scope') == 'catalog'
                    products = data.get('products', [])
                    
                    # Check that MFR-B's product IS in the list
                    mfr_b_product_visible = any(
                        p.get('id') == mfr_b_product_id or 
                        p.get('name') == mfr_b_product_name or
                        p.get('sku') == mfr_b_sku
                        for p in products
                    )
                    
                    if scope_correct and mfr_b_product_visible:
                        log_test(
                            "Retailer sees BOTH manufacturers' products",
                            True,
                            f"scope='catalog', MFR-B product IS visible, total {len(products)} products"
                        )
                    else:
                        log_test(
                            "Retailer sees BOTH manufacturers' products",
                            False,
                            f"Expected scope='catalog' with MFR-B product. Got scope={data.get('scope')}, mfr_b_visible={mfr_b_product_visible}"
                        )
                
                # ============================================================================
                # G) GET /api/products/mine unchanged
                # ============================================================================
                print("G) Testing GET /api/products/mine unchanged")
                print("-" * 80)
                
                # Test as MFR-B
                resp = mfr_b_session.get(f"{BASE_URL}/products/mine")
                data = resp.json()
                
                mfr_b_mine_products = data.get('products', [])
                all_owned_by_b = all(
                    (p.get('createdBy') or p.get('manufacturer', {}).get('id')) == mfr_b_user_id
                    for p in mfr_b_mine_products
                )
                
                if resp.status_code == 200 and all_owned_by_b:
                    log_test(
                        "Manufacturer B GET /api/products/mine",
                        True,
                        f"Returns only MFR-B's products ({len(mfr_b_mine_products)} products)"
                    )
                else:
                    log_test(
                        "Manufacturer B GET /api/products/mine",
                        False,
                        f"Expected only MFR-B's products. all_owned_by_b={all_owned_by_b}"
                    )
                
                # Test as MFR-A
                resp = mfr_a_session_fresh.get(f"{BASE_URL}/products/mine")
                data = resp.json()
                
                mfr_a_mine_products = data.get('products', [])
                all_owned_by_a = all(
                    (p.get('createdBy') or p.get('manufacturer', {}).get('id')) == mfr_a_user_id_fresh
                    for p in mfr_a_mine_products
                )
                
                if resp.status_code == 200 and all_owned_by_a:
                    log_test(
                        "Manufacturer A GET /api/products/mine",
                        True,
                        f"Returns only MFR-A's products ({len(mfr_a_mine_products)} products)"
                    )
                else:
                    log_test(
                        "Manufacturer A GET /api/products/mine",
                        False,
                        f"Expected only MFR-A's products. all_owned_by_a={all_owned_by_a}"
                    )

except Exception as e:
    log_test("Two-manufacturer isolation test", False, f"Exception: {str(e)}")

# ============================================================================
# Summary
# ============================================================================
print()
print("=" * 80)
print("TEST SUMMARY")
print("=" * 80)

passed_count = sum(1 for r in results if r['passed'])
failed_count = len(results) - passed_count

print(f"\nTotal Tests: {len(results)}")
print(f"✅ Passed: {passed_count}")
print(f"❌ Failed: {failed_count}")
print()

if failed_count > 0:
    print("FAILED TESTS:")
    for r in results:
        if not r['passed']:
            print(f"  ❌ {r['name']}")
            if r['details']:
                print(f"     {r['details']}")
    print()

print("=" * 80)
print(f"Overall: {'✅ ALL TESTS PASSED' if failed_count == 0 else '❌ SOME TESTS FAILED'}")
print("=" * 80)
