#!/usr/bin/env python3
"""
Security Fixes Testing Script
Tests SEC-001, SEC-002, SEC-P3 (rate limiting), and SEC-P3 (CSV formula injection)
"""
import requests
import time
import os
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_URL = f"{BASE_URL}/api"

# Test credentials
SUPER_ADMIN = {"email": "stupidsid", "password": "NYE@2022"}
RETAILER = {"email": "demo@procur.in", "password": "Demo@2026"}
SELLER = {"email": "seller@procur.in", "password": "Seller@2026"}

print(f"\n{'='*80}")
print(f"SECURITY FIXES TESTING - {datetime.now().isoformat()}")
print(f"Base URL: {BASE_URL}")
print(f"{'='*80}\n")

# Helper functions
def login(credentials):
    """Login and return session with cookies"""
    session = requests.Session()
    resp = session.post(f"{API_URL}/auth/login", json=credentials)
    if resp.status_code == 200:
        print(f"✅ Logged in as {credentials['email']}")
        return session
    else:
        print(f"❌ Login failed for {credentials['email']}: {resp.status_code} {resp.text}")
        return None

def test_section(title):
    """Print test section header"""
    print(f"\n{'─'*80}")
    print(f"  {title}")
    print(f"{'─'*80}")

# ============================================================================
# SEC-001: GET /api/products requires auth AND strips internal pricing fields
# ============================================================================
test_section("SEC-001: GET /api/products Authentication & Field Stripping")

print("\n1️⃣  Test: Anonymous GET /api/products → expect 401")
try:
    resp = requests.get(f"{API_URL}/products")
    if resp.status_code == 401:
        data = resp.json()
        if "Not authenticated" in data.get("error", ""):
            print(f"✅ PASS: Anonymous access blocked with 401")
            print(f"   Error message: {data.get('error')}")
        else:
            print(f"❌ FAIL: Got 401 but wrong error message: {data.get('error')}")
    else:
        print(f"❌ FAIL: Expected 401, got {resp.status_code}")
        print(f"   Response: {resp.text[:200]}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n2️⃣  Test: Retailer GET /api/products → expect 200 with scope='catalog', no internal pricing")
try:
    retailer_session = login(RETAILER)
    if retailer_session:
        resp = retailer_session.get(f"{API_URL}/products")
        if resp.status_code == 200:
            data = resp.json()
            if data.get("scope") == "catalog":
                print(f"✅ PASS: Retailer got scope='catalog'")
                products = data.get("products", [])
                if products:
                    product = products[0]
                    # Check that internal fields are stripped
                    forbidden_fields = ["basePrice", "payoutPrice", "commission", "markupPct", "commissionPct"]
                    found_forbidden = [f for f in forbidden_fields if f in product]
                    if found_forbidden:
                        print(f"❌ FAIL: Found forbidden fields in product: {found_forbidden}")
                        print(f"   Product keys: {list(product.keys())}")
                    else:
                        print(f"✅ PASS: No internal pricing fields found")
                        # Verify mrp equals retailerPrice (if retailerPrice exists)
                        if "retailerPrice" in product:
                            if product.get("mrp") == product.get("retailerPrice"):
                                print(f"✅ PASS: mrp equals retailerPrice ({product.get('mrp')})")
                            else:
                                print(f"❌ FAIL: mrp ({product.get('mrp')}) != retailerPrice ({product.get('retailerPrice')})")
                        else:
                            print(f"✅ PASS: retailerPrice not in response (stripped correctly)")
                else:
                    print(f"⚠️  WARNING: No products in catalog to verify field stripping")
            else:
                print(f"❌ FAIL: Expected scope='catalog', got '{data.get('scope')}'")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}")
            print(f"   Response: {resp.text[:200]}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n3️⃣  Test: Admin GET /api/products → expect 200 with scope='catalog', same field stripping")
try:
    admin_session = login(SUPER_ADMIN)
    if admin_session:
        resp = admin_session.get(f"{API_URL}/products")
        if resp.status_code == 200:
            data = resp.json()
            if data.get("scope") == "catalog":
                print(f"✅ PASS: Admin got scope='catalog'")
                products = data.get("products", [])
                if products:
                    product = products[0]
                    forbidden_fields = ["basePrice", "payoutPrice", "commission", "markupPct", "commissionPct"]
                    found_forbidden = [f for f in forbidden_fields if f in product]
                    if found_forbidden:
                        print(f"❌ FAIL: Found forbidden fields: {found_forbidden}")
                    else:
                        print(f"✅ PASS: No internal pricing fields found for admin")
                else:
                    print(f"⚠️  WARNING: No products to verify")
            else:
                print(f"❌ FAIL: Expected scope='catalog', got '{data.get('scope')}'")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n4️⃣  Test: Manufacturer GET /api/products → expect 200 with scope='own', full pricing visible")
try:
    seller_session = login(SELLER)
    if seller_session:
        resp = seller_session.get(f"{API_URL}/products")
        if resp.status_code == 200:
            data = resp.json()
            if data.get("scope") == "own":
                print(f"✅ PASS: Manufacturer got scope='own'")
                products = data.get("products", [])
                if products:
                    product = products[0]
                    # Manufacturer should see full pricing on their own products
                    expected_fields = ["basePrice", "payoutPrice", "commission"]
                    found_fields = [f for f in expected_fields if f in product]
                    if len(found_fields) == len(expected_fields):
                        print(f"✅ PASS: Manufacturer sees full pricing fields: {found_fields}")
                    else:
                        print(f"⚠️  WARNING: Some pricing fields missing: found {found_fields}, expected {expected_fields}")
                else:
                    print(f"⚠️  WARNING: No products to verify")
            else:
                print(f"❌ FAIL: Expected scope='own', got '{data.get('scope')}'")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n5️⃣  Test: Manufacturer GET /api/products/mine → still works")
try:
    if seller_session:
        resp = seller_session.get(f"{API_URL}/products/mine")
        if resp.status_code == 200:
            data = resp.json()
            print(f"✅ PASS: GET /api/products/mine works (returned {len(data.get('products', []))} products)")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

# ============================================================================
# SEC-002: GET /api/onboarding/{id} requires auth + ownership check
# ============================================================================
test_section("SEC-002: GET /api/onboarding/{id} Auth + Ownership")

print("\n1️⃣  Test: Anonymous GET /api/onboarding/{uuid} → expect 401")
try:
    test_uuid = "00000000-0000-0000-0000-000000000000"
    resp = requests.get(f"{API_URL}/onboarding/{test_uuid}")
    if resp.status_code == 401:
        data = resp.json()
        if "Not authenticated" in data.get("error", ""):
            print(f"✅ PASS: Anonymous access blocked with 401")
            print(f"   Error message: {data.get('error')}")
        else:
            print(f"❌ FAIL: Got 401 but wrong error: {data.get('error')}")
    else:
        print(f"❌ FAIL: Expected 401, got {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n2️⃣  Test: Create onboarding doc as retailer, then verify ownership")
try:
    if retailer_session:
        # Create onboarding doc
        ts = int(time.time())
        onboarding_data = {
            "role": "retailer",
            "name": f"Test Onboarding {ts}",
            "email": f"test-onb-{ts}@x.in",
            "mobile": f"9{ts % 1000000000}",
            "businessName": "Test Biz"
        }
        resp = retailer_session.post(f"{API_URL}/onboarding", json=onboarding_data)
        if resp.status_code == 200:
            data = resp.json()
            onboarding_id = data.get("id")
            print(f"✅ PASS: Created onboarding doc with id: {onboarding_id}")
            
            # Test: Same user can access
            print("\n   2a. Same user GET /api/onboarding/{id} → expect 200")
            resp2 = retailer_session.get(f"{API_URL}/onboarding/{onboarding_id}")
            if resp2.status_code == 200:
                print(f"   ✅ PASS: Owner can access their own doc")
            else:
                print(f"   ❌ FAIL: Owner got {resp2.status_code}, expected 200")
            
            # Test: Different user (seller) cannot access
            print("\n   2b. Different user (seller) GET /api/onboarding/{id} → expect 403")
            if seller_session:
                resp3 = seller_session.get(f"{API_URL}/onboarding/{onboarding_id}")
                if resp3.status_code == 403:
                    print(f"   ✅ PASS: Non-owner blocked with 403")
                else:
                    print(f"   ❌ FAIL: Expected 403, got {resp3.status_code}")
            
            # Test: Admin can access
            print("\n   2c. Admin GET /api/onboarding/{id} → expect 200")
            if admin_session:
                resp4 = admin_session.get(f"{API_URL}/onboarding/{onboarding_id}")
                if resp4.status_code == 200:
                    print(f"   ✅ PASS: Admin can access any doc")
                else:
                    print(f"   ❌ FAIL: Admin got {resp4.status_code}, expected 200")
            
            # Test: Non-existent ID
            print("\n   2d. GET /api/onboarding/does-not-exist → expect 404")
            resp5 = retailer_session.get(f"{API_URL}/onboarding/does-not-exist-uuid")
            if resp5.status_code == 404:
                print(f"   ✅ PASS: Non-existent doc returns 404")
            else:
                print(f"   ❌ FAIL: Expected 404, got {resp5.status_code}")
        else:
            print(f"❌ FAIL: Could not create onboarding doc: {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

# ============================================================================
# SEC-P3: /api/store/{slug}/track rate limiting
# ============================================================================
test_section("SEC-P3: /api/store/{slug}/track Rate Limiting")

print("\n1️⃣  Test: Fire 35 rapid POST requests from same IP → verify rate cap")
print("   (All should return 202, but only first 30 should be recorded)")
try:
    # First, get a valid seller slug
    if seller_session:
        # Get seller's storefront slug (assuming seller has one)
        # We'll use a test slug - in production this would be the actual seller's slug
        test_slug = "vendor-marketplace-221"  # From the review request
        
        # Fire 35 requests with same IP
        test_ip = "10.99.0.1"
        success_count = 0
        for i in range(35):
            resp = requests.post(
                f"{API_URL}/store/{test_slug}/track",
                json={"kind": "view"},
                headers={"X-Forwarded-For": test_ip}
            )
            if resp.status_code == 202:
                success_count += 1
        
        if success_count == 35:
            print(f"✅ PASS: All 35 requests returned 202 (analytics never blocks)")
            print(f"   Note: Rate limiting is silent - excess events are dropped server-side")
            print(f"   To verify cap, check analytics endpoint shows ≤30 events")
        else:
            print(f"❌ FAIL: Only {success_count}/35 requests returned 202")
        
        # Wait a moment for async processing
        time.sleep(1)
        
        # Check analytics to verify cap (if seller has access)
        print("\n   Checking analytics to verify rate cap...")
        resp = seller_session.get(f"{API_URL}/seller/storefront/analytics?days=1")
        if resp.status_code == 200:
            data = resp.json()
            print(f"   ℹ️  Analytics response received (implementation may vary)")
            # Note: The actual verification would require checking the database
            # or analytics service to confirm only 30 events were recorded
        else:
            print(f"   ℹ️  Could not verify analytics (status {resp.status_code})")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n2️⃣  Test: Verify endpoint always returns 202 and responds quickly")
try:
    test_slug = "vendor-marketplace-221"
    start = time.time()
    resp = requests.post(
        f"{API_URL}/store/{test_slug}/track",
        json={"kind": "view"},
        headers={"X-Forwarded-For": "10.99.0.99"}
    )
    elapsed_ms = (time.time() - start) * 1000
    
    if resp.status_code == 202:
        print(f"✅ PASS: Endpoint returned 202")
    else:
        print(f"❌ FAIL: Expected 202, got {resp.status_code}")
    
    if elapsed_ms < 500:
        print(f"✅ PASS: Response time {elapsed_ms:.0f}ms < 500ms")
    else:
        print(f"⚠️  WARNING: Response time {elapsed_ms:.0f}ms >= 500ms")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

# ============================================================================
# SEC-P3: CSV formula-injection guard
# ============================================================================
test_section("SEC-P3: CSV Formula-Injection Guard")

print("\n1️⃣  Test: GET /api/seller/storefront/analytics/export.csv")
try:
    if seller_session:
        resp = seller_session.get(f"{API_URL}/seller/storefront/analytics/export.csv?days=7")
        if resp.status_code == 200:
            csv_content = resp.text
            print(f"✅ PASS: CSV export returned 200")
            print(f"   Content-Type: {resp.headers.get('Content-Type')}")
            
            # Check for slug in metadata
            if "Slug" in csv_content or "slug" in csv_content.lower():
                print(f"✅ PASS: CSV includes slug in metadata")
            else:
                print(f"⚠️  WARNING: Slug not found in CSV metadata")
            
            # Check for formula injection protection
            # If slug starts with dangerous chars, it should be prefixed with '
            lines = csv_content.split('\n')
            print(f"   CSV has {len(lines)} lines")
            
            # Look for any cells starting with dangerous characters
            dangerous_chars = ['=', '+', '-', '@']
            found_dangerous = False
            for line in lines[:10]:  # Check first 10 lines
                for char in dangerous_chars:
                    if line.strip().startswith(char):
                        found_dangerous = True
                        print(f"   ⚠️  Found line starting with '{char}': {line[:50]}")
            
            if not found_dangerous:
                print(f"✅ PASS: No unescaped dangerous characters found in CSV")
            
            # For a normal slug, verify it's not unnecessarily escaped
            if "vendor-marketplace-221" in csv_content:
                print(f"✅ PASS: Normal slug appears correctly in CSV")
            
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}")
            print(f"   Response: {resp.text[:200]}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

# ============================================================================
# REGRESSION TESTS
# ============================================================================
test_section("REGRESSION TESTS: Verify existing functionality still works")

print("\n1️⃣  Test: Retailer GET /api/products/mine (if applicable)")
try:
    if retailer_session:
        resp = retailer_session.get(f"{API_URL}/products/mine")
        # Retailers don't have products, so this might return empty or 403
        if resp.status_code in [200, 403]:
            print(f"✅ PASS: GET /api/products/mine returned {resp.status_code} (expected)")
        else:
            print(f"⚠️  WARNING: Unexpected status {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

print("\n2️⃣  Test: Anonymous GET /api/store/{slug} still works")
try:
    test_slug = "vendor-marketplace-221"
    resp = requests.get(f"{API_URL}/store/{test_slug}")
    if resp.status_code == 200:
        data = resp.json()
        print(f"✅ PASS: Anonymous storefront access works")
        # Verify products have prices stripped
        products = data.get("products", [])
        if products:
            product = products[0]
            forbidden_fields = ["basePrice", "payoutPrice", "commission"]
            found_forbidden = [f for f in forbidden_fields if f in product]
            if found_forbidden:
                print(f"   ⚠️  WARNING: Found internal fields in storefront: {found_forbidden}")
            else:
                print(f"   ✅ PASS: Storefront products have internal pricing stripped")
    else:
        print(f"⚠️  WARNING: Storefront returned {resp.status_code}")
except Exception as e:
    print(f"❌ FAIL: Exception - {e}")

# ============================================================================
# SUMMARY
# ============================================================================
print(f"\n{'='*80}")
print(f"SECURITY TESTING COMPLETE")
print(f"{'='*80}\n")
print("Review the results above for any ❌ FAIL markers.")
print("All critical security fixes should show ✅ PASS.\n")
