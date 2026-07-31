#!/usr/bin/env python3
"""
Backend test for Public Seller Storefront API
Tests all scenarios A-F from the review request:
- Slug retrieval (GET /api/seller/storefront)
- Slug update validation (POST /api/seller/storefront)
- Slug collision handling
- Public GET /api/store/[slug] (anonymous OK)
- Isolation between manufacturers
- Out-of-stock filter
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
SELLER_CREDS = {"email": "seller@procur.in", "password": "Seller@2026"}
RETAILER_CREDS = {"email": "demo@procur.in", "password": "Demo@2026"}

# Test results
results = []

def log_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    results.append({"name": name, "passed": passed, "details": details})
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def login(email, password):
    """Login and return session + user data"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/auth/login", json={"email": email, "password": password})
    if resp.status_code == 200:
        data = resp.json()
        user = data.get('user', {})
        return session, user.get('id'), user.get('role')
    return None, None, None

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
    return resp.status_code in [200, 201]

def create_product(session, name, sku, mrp=700, ready_stock=True):
    """Create a product as manufacturer"""
    payload = {
        "name": name,
        "category": "Sneakers",
        "gender": "Men",
        "mrp": mrp,
        "material": "Canvas",
        "description": "Test product for storefront testing",
        "colors": ["Red"],
        "sizes": ["10"],
        "sku": sku,
        "readyStock": ready_stock
    }
    resp = session.post(f"{BASE_URL}/products", json=payload)
    if resp.status_code == 201:
        return resp.json().get('product', {}).get('id')
    return None

print("=" * 80)
print("PUBLIC SELLER STOREFRONT API TEST SUITE")
print("=" * 80)
print()

# ============================================================================
# A) Slug retrieval
# ============================================================================
print("A) Testing Slug Retrieval")
print("-" * 80)

seller_session = None
seller_user_id = None
seller_slug = None

try:
    # A.1: Login as seller
    seller_session, seller_user_id, seller_role = login(SELLER_CREDS['email'], SELLER_CREDS['password'])
    
    if not seller_session:
        log_test("A.1: Login as seller@procur.in", False, "Failed to login")
    else:
        log_test("A.1: Login as seller@procur.in", True, f"userId: {seller_user_id}, role: {seller_role}")
        
        # A.2: GET /api/seller/storefront (should return slug)
        resp = seller_session.get(f"{BASE_URL}/seller/storefront")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok') and data.get('slug'):
            seller_slug = data.get('slug')
            storefront_path = data.get('storefrontPath')
            log_test(
                "A.2: GET /api/seller/storefront returns slug",
                True,
                f"slug: {seller_slug}, storefrontPath: {storefront_path}"
            )
        else:
            log_test(
                "A.2: GET /api/seller/storefront returns slug",
                False,
                f"Expected 200 with slug. Got: {resp.status_code} - {data}"
            )
        
        # A.3: GET again (should return same slug - persistence check)
        resp2 = seller_session.get(f"{BASE_URL}/seller/storefront")
        data2 = resp2.json()
        
        if resp2.status_code == 200 and data2.get('slug') == seller_slug:
            log_test(
                "A.3: GET again returns same slug (persistence)",
                True,
                f"slug: {data2.get('slug')} (matches previous)"
            )
        else:
            log_test(
                "A.3: GET again returns same slug (persistence)",
                False,
                f"Expected same slug {seller_slug}. Got: {data2.get('slug')}"
            )
        
        # A.4: Anonymous GET (should return 403)
        resp_anon = requests.get(f"{BASE_URL}/seller/storefront")
        data_anon = resp_anon.json()
        
        if resp_anon.status_code == 403 and data_anon.get('error') == 'Manufacturer only.':
            log_test(
                "A.4: Anonymous GET returns 403",
                True,
                f"error: {data_anon.get('error')}"
            )
        else:
            log_test(
                "A.4: Anonymous GET returns 403",
                False,
                f"Expected 403 with 'Manufacturer only.' Got: {resp_anon.status_code} - {data_anon}"
            )
        
        # A.5: Retailer session GET (should return 403)
        retailer_session, retailer_user_id, retailer_role = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
        
        if not retailer_session:
            log_test("A.5: Login as retailer", False, "Failed to login as retailer")
        else:
            resp_retailer = retailer_session.get(f"{BASE_URL}/seller/storefront")
            data_retailer = resp_retailer.json()
            
            if resp_retailer.status_code == 403 and data_retailer.get('error') == 'Manufacturer only.':
                log_test(
                    "A.5: Retailer session GET returns 403",
                    True,
                    f"error: {data_retailer.get('error')}"
                )
            else:
                log_test(
                    "A.5: Retailer session GET returns 403",
                    False,
                    f"Expected 403 with 'Manufacturer only.' Got: {resp_retailer.status_code} - {data_retailer}"
                )

except Exception as e:
    log_test("A) Slug retrieval", False, f"Exception: {str(e)}")

# ============================================================================
# B) Slug update validation
# ============================================================================
print("B) Testing Slug Update Validation")
print("-" * 80)

try:
    if not seller_session:
        log_test("B) Slug update validation", False, "No seller session available")
    else:
        # B.1: POST with no slug (empty body)
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={})
        data = resp.json()
        
        if resp.status_code == 400 and 'at least 3 characters' in data.get('error', ''):
            log_test(
                "B.1: POST with no slug returns 400",
                True,
                f"error: {data.get('error')}"
            )
        else:
            log_test(
                "B.1: POST with no slug returns 400",
                False,
                f"Expected 400 with length error. Got: {resp.status_code} - {data}"
            )
        
        # B.2: POST with slug too short (2 chars)
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "ab"})
        data = resp.json()
        
        if resp.status_code == 400 and 'at least 3 characters' in data.get('error', ''):
            log_test(
                "B.2: POST with slug 'ab' (too short) returns 400",
                True,
                f"error: {data.get('error')}"
            )
        else:
            log_test(
                "B.2: POST with slug 'ab' (too short) returns 400",
                False,
                f"Expected 400 with length error. Got: {resp.status_code} - {data}"
            )
        
        # B.3: POST with reserved slug 'admin'
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "admin"})
        data = resp.json()
        
        if resp.status_code == 400 and 'reserved' in data.get('error', '').lower():
            log_test(
                "B.3: POST with slug 'admin' (reserved) returns 400",
                True,
                f"error: {data.get('error')}"
            )
        else:
            log_test(
                "B.3: POST with slug 'admin' (reserved) returns 400",
                False,
                f"Expected 400 with reserved error. Got: {resp.status_code} - {data}"
            )
        
        # B.4: POST with reserved slug 'api'
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "api"})
        data = resp.json()
        
        if resp.status_code == 400 and 'reserved' in data.get('error', '').lower():
            log_test(
                "B.4: POST with slug 'api' (reserved) returns 400",
                True,
                f"error: {data.get('error')}"
            )
        else:
            log_test(
                "B.4: POST with slug 'api' (reserved) returns 400",
                False,
                f"Expected 400 with reserved error. Got: {resp.status_code} - {data}"
            )
        
        # B.5: POST with reserved slug 'seller'
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "seller"})
        data = resp.json()
        
        if resp.status_code == 400 and 'reserved' in data.get('error', '').lower():
            log_test(
                "B.5: POST with slug 'seller' (reserved) returns 400",
                True,
                f"error: {data.get('error')}"
            )
        else:
            log_test(
                "B.5: POST with slug 'seller' (reserved) returns 400",
                False,
                f"Expected 400 with reserved error. Got: {resp.status_code} - {data}"
            )
        
        # B.6: POST with reserved slug 'store'
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "store"})
        data = resp.json()
        
        if resp.status_code == 400 and 'reserved' in data.get('error', '').lower():
            log_test(
                "B.6: POST with slug 'store' (reserved) returns 400",
                True,
                f"error: {data.get('error')}"
            )
        else:
            log_test(
                "B.6: POST with slug 'store' (reserved) returns 400",
                False,
                f"Expected 400 with reserved error. Got: {resp.status_code} - {data}"
            )
        
        # B.7: POST with valid custom slug
        timestamp = int(time.time())
        custom_slug = f"my-cool-store-{timestamp}"
        resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": custom_slug})
        data = resp.json()
        
        if resp.status_code == 200 and data.get('slug') == custom_slug:
            log_test(
                "B.7: POST with valid custom slug returns 200",
                True,
                f"slug: {data.get('slug')}, storefrontPath: {data.get('storefrontPath')}"
            )
            seller_slug = custom_slug  # Update for later tests
        else:
            log_test(
                "B.7: POST with valid custom slug returns 200",
                False,
                f"Expected 200 with slug {custom_slug}. Got: {resp.status_code} - {data}"
            )
        
        # B.8: GET immediately after POST (should return new slug)
        resp = seller_session.get(f"{BASE_URL}/seller/storefront")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('slug') == custom_slug:
            log_test(
                "B.8: GET after POST returns new slug",
                True,
                f"slug: {data.get('slug')}"
            )
        else:
            log_test(
                "B.8: GET after POST returns new slug",
                False,
                f"Expected slug {custom_slug}. Got: {data.get('slug')}"
            )
        
        # B.9: POST as retailer (should return 403)
        if retailer_session:
            resp = retailer_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "retailer-test"})
            data = resp.json()
            
            if resp.status_code == 403 and data.get('error') == 'Manufacturer only.':
                log_test(
                    "B.9: POST as retailer returns 403",
                    True,
                    f"error: {data.get('error')}"
                )
            else:
                log_test(
                    "B.9: POST as retailer returns 403",
                    False,
                    f"Expected 403 with 'Manufacturer only.' Got: {resp.status_code} - {data}"
                )

except Exception as e:
    log_test("B) Slug update validation", False, f"Exception: {str(e)}")

# ============================================================================
# C) Slug collision
# ============================================================================
print("C) Testing Slug Collision")
print("-" * 80)

mfr_c_session = None
mfr_c_user_id = None
mfr_c_slug = None

try:
    # Register a fresh manufacturer
    timestamp = int(time.time())
    mfr_c_email = f"mfrc-{timestamp}@procur.in"
    mfr_c_mobile = f"9{str(timestamp)[-9:]}"
    mfr_c_password = "TestC@2026"
    mfr_c_name = "Test MFR C"
    
    print(f"   Registering manufacturer C: {mfr_c_email}")
    registered = register_manufacturer(mfr_c_name, mfr_c_email, mfr_c_password, mfr_c_mobile)
    
    if not registered:
        log_test("C.1: Register Manufacturer C", False, "Failed to register new manufacturer")
    else:
        log_test("C.1: Register Manufacturer C", True, f"Successfully registered {mfr_c_email}")
        
        # Login as manufacturer C
        mfr_c_session, mfr_c_user_id, mfr_c_role = login(mfr_c_email, mfr_c_password)
        
        if not mfr_c_session:
            log_test("C.2: Login as Manufacturer C", False, "Failed to login")
        else:
            log_test("C.2: Login as Manufacturer C", True, f"userId: {mfr_c_user_id}")
            
            # C.3: Try to use the SAME slug as seller@procur.in (should return 409)
            resp = mfr_c_session.post(f"{BASE_URL}/seller/storefront", json={"slug": seller_slug})
            data = resp.json()
            
            if resp.status_code == 409 and 'already taken' in data.get('error', '').lower():
                log_test(
                    "C.3: POST with existing slug returns 409 (collision)",
                    True,
                    f"error: {data.get('error')}"
                )
            else:
                log_test(
                    "C.3: POST with existing slug returns 409 (collision)",
                    False,
                    f"Expected 409 with collision error. Got: {resp.status_code} - {data}"
                )
            
            # C.4: Change to a unique slug for MFR-C (should succeed)
            mfr_c_slug = f"mfr-c-store-{timestamp}"
            resp = mfr_c_session.post(f"{BASE_URL}/seller/storefront", json={"slug": mfr_c_slug})
            data = resp.json()
            
            if resp.status_code == 200 and data.get('slug') == mfr_c_slug:
                log_test(
                    "C.4: POST with unique slug for MFR-C returns 200",
                    True,
                    f"slug: {data.get('slug')}"
                )
            else:
                log_test(
                    "C.4: POST with unique slug for MFR-C returns 200",
                    False,
                    f"Expected 200 with slug {mfr_c_slug}. Got: {resp.status_code} - {data}"
                )

except Exception as e:
    log_test("C) Slug collision", False, f"Exception: {str(e)}")

# ============================================================================
# D) Public GET /api/store/[slug] (anonymous OK)
# ============================================================================
print("D) Testing Public GET /api/store/[slug]")
print("-" * 80)

try:
    # D.1: GET /api/store/<seller slug> (anonymous)
    resp = requests.get(f"{BASE_URL}/store/{seller_slug}")
    data = resp.json()
    
    if resp.status_code == 200 and data.get('ok'):
        seller_info = data.get('seller', {})
        products = data.get('products', [])
        
        # Check seller info
        has_name = bool(seller_info.get('name'))
        has_location = bool(seller_info.get('location'))
        has_verified = 'verified' in seller_info
        
        # Check products
        all_products_owned_by_seller = all(p.get('createdBy') == seller_user_id for p in products)
        all_products_in_stock = all(p.get('readyStock') != False for p in products)
        
        if has_name and has_location and has_verified and all_products_owned_by_seller:
            log_test(
                "D.1: GET /api/store/<seller slug> returns 200 with seller + products",
                True,
                f"seller: {seller_info.get('name')}, location: {seller_info.get('location')}, verified: {seller_info.get('verified')}, products: {len(products)}"
            )
        else:
            log_test(
                "D.1: GET /api/store/<seller slug> returns 200 with seller + products",
                False,
                f"Missing fields or wrong data. has_name={has_name}, has_location={has_location}, has_verified={has_verified}, all_owned={all_products_owned_by_seller}"
            )
        
        # D.2: Check isolation (all products belong to seller)
        if all_products_owned_by_seller:
            log_test(
                "D.2: All products belong to seller (isolation check)",
                True,
                f"All {len(products)} products have createdBy={seller_user_id}"
            )
        else:
            log_test(
                "D.2: All products belong to seller (isolation check)",
                False,
                f"Some products don't belong to seller"
            )
        
        # D.3: Check out-of-stock filter (readyStock != false)
        if all_products_in_stock:
            log_test(
                "D.3: Out-of-stock products filtered out (readyStock != false)",
                True,
                f"All {len(products)} products have readyStock != false"
            )
        else:
            log_test(
                "D.3: Out-of-stock products filtered out (readyStock != false)",
                False,
                f"Some products have readyStock=false"
            )
    else:
        log_test(
            "D.1: GET /api/store/<seller slug> returns 200",
            False,
            f"Expected 200 with ok=true. Got: {resp.status_code} - {data}"
        )
    
    # D.4: GET /api/store/does-not-exist-xyz (should return 404)
    resp = requests.get(f"{BASE_URL}/store/does-not-exist-xyz")
    data = resp.json()
    
    if resp.status_code == 404 and data.get('error') == 'Storefront not found.':
        log_test(
            "D.4: GET /api/store/does-not-exist-xyz returns 404",
            True,
            f"error: {data.get('error')}"
        )
    else:
        log_test(
            "D.4: GET /api/store/does-not-exist-xyz returns 404",
            False,
            f"Expected 404 with 'Storefront not found.' Got: {resp.status_code} - {data}"
        )

except Exception as e:
    log_test("D) Public GET /api/store/[slug]", False, f"Exception: {str(e)}")

# ============================================================================
# E) Isolation between manufacturers
# ============================================================================
print("E) Testing Isolation Between Manufacturers")
print("-" * 80)

try:
    if not mfr_c_session or not mfr_c_slug:
        log_test("E) Isolation", False, "MFR-C session or slug not available")
    else:
        # E.1: GET /api/store/<MFR-C slug> as anonymous
        resp = requests.get(f"{BASE_URL}/store/{mfr_c_slug}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            mfr_c_products = data.get('products', [])
            
            # Check that products array does NOT include seller@procur.in's products
            no_seller_products = all(p.get('createdBy') != seller_user_id for p in mfr_c_products)
            
            if no_seller_products:
                log_test(
                    "E.1: GET /api/store/<MFR-C slug> returns 200 (anonymous)",
                    True,
                    f"products: {len(mfr_c_products)}, no seller@procur.in products"
                )
            else:
                log_test(
                    "E.1: GET /api/store/<MFR-C slug> returns 200 (anonymous)",
                    False,
                    f"ISOLATION BREACH: seller@procur.in products found in MFR-C storefront"
                )
            
            # E.2: Create a product as MFR-C
            timestamp = int(time.time())
            mfr_c_product_name = f"MFR-C Sneaker {timestamp}"
            mfr_c_sku = f"MFRC-{timestamp}"
            
            print(f"   Creating product as MFR-C: {mfr_c_product_name}")
            mfr_c_product_id = create_product(mfr_c_session, mfr_c_product_name, mfr_c_sku)
            
            if not mfr_c_product_id:
                log_test("E.2: Create product as MFR-C", False, "Failed to create product")
            else:
                log_test("E.2: Create product as MFR-C", True, f"productId: {mfr_c_product_id}")
                
                # E.3: GET /api/store/<MFR-C slug> again (new product should be visible)
                resp = requests.get(f"{BASE_URL}/store/{mfr_c_slug}")
                data = resp.json()
                
                if resp.status_code == 200:
                    mfr_c_products_after = data.get('products', [])
                    new_product_visible = any(p.get('id') == mfr_c_product_id for p in mfr_c_products_after)
                    
                    if new_product_visible:
                        log_test(
                            "E.3: GET /api/store/<MFR-C slug> shows new product",
                            True,
                            f"New product {mfr_c_product_id} is visible"
                        )
                    else:
                        log_test(
                            "E.3: GET /api/store/<MFR-C slug> shows new product",
                            False,
                            f"New product {mfr_c_product_id} NOT visible"
                        )
                else:
                    log_test("E.3: GET /api/store/<MFR-C slug> after product creation", False, f"Got {resp.status_code}")
                
                # E.4: GET /api/store/<seller slug> (MFR-C's product should NOT appear)
                resp = requests.get(f"{BASE_URL}/store/{seller_slug}")
                data = resp.json()
                
                if resp.status_code == 200:
                    seller_products = data.get('products', [])
                    mfr_c_product_leaked = any(p.get('id') == mfr_c_product_id for p in seller_products)
                    
                    if not mfr_c_product_leaked:
                        log_test(
                            "E.4: GET /api/store/<seller slug> does NOT show MFR-C product",
                            True,
                            f"MFR-C product {mfr_c_product_id} NOT in seller storefront (isolation OK)"
                        )
                    else:
                        log_test(
                            "E.4: GET /api/store/<seller slug> does NOT show MFR-C product",
                            False,
                            f"ISOLATION BREACH: MFR-C product {mfr_c_product_id} found in seller storefront"
                        )
                else:
                    log_test("E.4: GET /api/store/<seller slug>", False, f"Got {resp.status_code}")
        else:
            log_test("E.1: GET /api/store/<MFR-C slug>", False, f"Got {resp.status_code} - {data}")

except Exception as e:
    log_test("E) Isolation", False, f"Exception: {str(e)}")

# ============================================================================
# F) Out-of-stock filter
# ============================================================================
print("F) Testing Out-of-Stock Filter")
print("-" * 80)

try:
    if not seller_session:
        log_test("F) Out-of-stock filter", False, "No seller session available")
    else:
        # F.1: Get one existing product from seller
        resp = seller_session.get(f"{BASE_URL}/products/mine")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('products'):
            products = data.get('products', [])
            if len(products) > 0:
                test_product = products[0]
                test_product_id = test_product.get('id')
                
                print(f"   Using product: {test_product.get('name')} (ID: {test_product_id})")
                
                # F.2: Set readyStock to false
                resp = seller_session.post(
                    f"{BASE_URL}/seller/products/{test_product_id}/stock",
                    json={"readyStock": False}
                )
                
                if resp.status_code == 200:
                    log_test(
                        "F.2: Set product readyStock=false",
                        True,
                        f"Product {test_product_id} marked out of stock"
                    )
                    
                    # F.3: GET /api/store/<seller slug> (product should NOT be in response)
                    resp = requests.get(f"{BASE_URL}/store/{seller_slug}")
                    data = resp.json()
                    
                    if resp.status_code == 200:
                        storefront_products = data.get('products', [])
                        product_visible = any(p.get('id') == test_product_id for p in storefront_products)
                        
                        if not product_visible:
                            log_test(
                                "F.3: GET /api/store/<seller slug> does NOT show out-of-stock product",
                                True,
                                f"Product {test_product_id} correctly filtered out"
                            )
                        else:
                            log_test(
                                "F.3: GET /api/store/<seller slug> does NOT show out-of-stock product",
                                False,
                                f"OUT-OF-STOCK FILTER FAILED: Product {test_product_id} still visible"
                            )
                    else:
                        log_test("F.3: GET /api/store/<seller slug>", False, f"Got {resp.status_code}")
                    
                    # F.4: Restore readyStock to true (cleanup)
                    resp = seller_session.post(
                        f"{BASE_URL}/seller/products/{test_product_id}/stock",
                        json={"readyStock": True}
                    )
                    
                    if resp.status_code == 200:
                        log_test(
                            "F.4: Restore product readyStock=true (cleanup)",
                            True,
                            f"Product {test_product_id} restored"
                        )
                    else:
                        log_test(
                            "F.4: Restore product readyStock=true (cleanup)",
                            False,
                            f"Failed to restore: {resp.status_code}"
                        )
                else:
                    log_test("F.2: Set product readyStock=false", False, f"Got {resp.status_code}")
            else:
                log_test("F) Out-of-stock filter", False, "No products available for testing")
        else:
            log_test("F) Out-of-stock filter", False, f"Failed to get products: {resp.status_code}")

except Exception as e:
    log_test("F) Out-of-stock filter", False, f"Exception: {str(e)}")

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
