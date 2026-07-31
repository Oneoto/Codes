#!/usr/bin/env python3
"""
Backend test script for Storefront Branding Fields API
Tests scenarios A-F as specified in the review request
"""
import requests
import sys
import time
from datetime import datetime

# Load base URL from .env
BASE_URL = None
with open('/app/.env', 'r') as f:
    for line in f:
        if line.startswith('NEXT_PUBLIC_BASE_URL='):
            BASE_URL = line.split('=', 1)[1].strip() + '/api'
            break

if not BASE_URL:
    print("❌ NEXT_PUBLIC_BASE_URL not found in .env")
    sys.exit(1)

print(f"🔗 Base URL: {BASE_URL}\n")

# Test credentials
SELLER_EMAIL = "seller@procur.in"
SELLER_PASSWORD = "Seller@2026"
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

# Test counters
total_tests = 0
passed_tests = 0
failed_tests = 0

def test(name):
    """Decorator to track test execution"""
    def decorator(func):
        def wrapper(*args, **kwargs):
            global total_tests, passed_tests, failed_tests
            total_tests += 1
            print(f"\n{'='*80}")
            print(f"TEST {total_tests}: {name}")
            print('='*80)
            try:
                func(*args, **kwargs)
                passed_tests += 1
                print(f"✅ PASS: {name}")
            except AssertionError as e:
                failed_tests += 1
                print(f"❌ FAIL: {name}")
                print(f"   Error: {e}")
            except Exception as e:
                failed_tests += 1
                print(f"❌ ERROR: {name}")
                print(f"   Exception: {e}")
        return wrapper
    return decorator

def login(email, password):
    """Login and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/auth/login", json={"email": email, "password": password})
    print(f"Login {email}: {resp.status_code}")
    assert resp.status_code == 200, f"Login failed: {resp.text}"
    data = resp.json()
    assert data.get('ok'), f"Login failed: {data}"
    print(f"✓ Logged in as {data['user']['email']} (role: {data['user']['role']})")
    return session

# =============================================================================
# SCENARIO A: GET shape (manufacturer session)
# =============================================================================

@test("A1: GET /api/seller/storefront as manufacturer returns 200 with correct shape")
def test_a1_get_shape_manufacturer():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    print(f"GET /api/seller/storefront: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    print(f"Response keys: {list(data.keys())}")
    
    # Check top-level keys
    assert 'ok' in data, "Missing 'ok' key"
    assert data['ok'] is True, "ok should be True"
    assert 'slug' in data, "Missing 'slug' key"
    assert 'storefrontPath' in data, "Missing 'storefrontPath' key"
    assert 'branding' in data, "Missing 'branding' key"
    
    print(f"✓ Top-level keys present: ok, slug, storefrontPath, branding")
    print(f"  slug: {data['slug']}")
    print(f"  storefrontPath: {data['storefrontPath']}")

@test("A2: GET response branding object has all required keys")
def test_a2_branding_keys():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    data = resp.json()
    
    branding = data.get('branding', {})
    print(f"Branding keys: {list(branding.keys())}")
    
    required_keys = ['businessName', 'tagline', 'about', 'logoUrl', 'coverUrl']
    for key in required_keys:
        assert key in branding, f"Missing branding key: {key}"
    
    print(f"✓ All branding keys present: {', '.join(required_keys)}")
    print(f"  businessName: {branding.get('businessName')}")
    print(f"  tagline: {branding.get('tagline')}")
    print(f"  about: {branding.get('about')}")
    print(f"  logoUrl: {branding.get('logoUrl')}")
    print(f"  coverUrl: {branding.get('coverUrl')}")

@test("A3: storefrontPath format is correct")
def test_a3_storefront_path():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    data = resp.json()
    
    path = data.get('storefrontPath')
    slug = data.get('slug')
    
    assert path == f"/store/{slug}", f"Expected '/store/{slug}', got '{path}'"
    print(f"✓ storefrontPath format correct: {path}")

@test("A4: Anonymous GET returns 403")
def test_a4_anonymous_403():
    anon_session = requests.Session()
    resp = anon_session.get(f"{BASE_URL}/seller/storefront")
    print(f"Anonymous GET: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"✓ Anonymous access correctly blocked with 403")

@test("A5: Retailer session GET returns 403")
def test_a5_retailer_403():
    retailer_session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
    resp = retailer_session.get(f"{BASE_URL}/seller/storefront")
    print(f"Retailer GET: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"✓ Retailer access correctly blocked with 403")

# =============================================================================
# SCENARIO B: POST branding fields
# =============================================================================

@test("B1: POST tagline only")
def test_b1_post_tagline():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    tagline_value = "Verified since 2010"
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"tagline": tagline_value})
    print(f"POST tagline: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data.get('ok'), f"Expected ok=true: {data}"
    assert data['branding']['tagline'] == tagline_value, f"Expected tagline '{tagline_value}', got '{data['branding']['tagline']}'"
    print(f"✓ Tagline set to: {data['branding']['tagline']}")

@test("B2: GET after POST tagline - persistence check")
def test_b2_tagline_persists():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    data = resp.json()
    
    tagline = data['branding']['tagline']
    assert tagline == "Verified since 2010", f"Expected 'Verified since 2010', got '{tagline}'"
    print(f"✓ Tagline persisted: {tagline}")

@test("B3: POST about with multiline text")
def test_b3_post_about():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    about_value = "We are India's leading footwear factory.\nBased in Mumbai."
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"about": about_value})
    print(f"POST about: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data['branding']['about'] == about_value, f"About text mismatch"
    print(f"✓ About set to: {data['branding']['about'][:50]}...")

@test("B4: POST logoUrl")
def test_b4_post_logo():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    logo_url = "https://cdn.example.com/logo.png"
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"logoUrl": logo_url})
    print(f"POST logoUrl: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data['branding']['logoUrl'] == logo_url, f"logoUrl mismatch"
    print(f"✓ logoUrl set to: {data['branding']['logoUrl']}")

@test("B5: POST coverUrl")
def test_b5_post_cover():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    cover_url = "https://cdn.example.com/cover.jpg"
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"coverUrl": cover_url})
    print(f"POST coverUrl: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data['branding']['coverUrl'] == cover_url, f"coverUrl mismatch"
    print(f"✓ coverUrl set to: {data['branding']['coverUrl']}")

@test("B6: POST empty body returns 400")
def test_b6_empty_body():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={})
    print(f"POST empty body: {resp.status_code}")
    assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
    
    data = resp.json()
    assert 'Nothing to update' in data.get('error', ''), f"Expected 'Nothing to update' error, got: {data}"
    print(f"✓ Empty body correctly rejected with 400: {data['error']}")

@test("B7: POST unknown field only returns 400")
def test_b7_unknown_field():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"unknownField": "x"})
    print(f"POST unknown field: {resp.status_code}")
    assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
    
    data = resp.json()
    assert 'Nothing to update' in data.get('error', ''), f"Expected 'Nothing to update' error"
    print(f"✓ Unknown field correctly rejected with 400")

@test("B8: POST logoUrl=null clears it")
def test_b8_clear_logo():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"logoUrl": None})
    print(f"POST logoUrl=null: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data['branding']['logoUrl'] is None, f"Expected logoUrl=null, got {data['branding']['logoUrl']}"
    print(f"✓ logoUrl cleared to null")

@test("B9: POST logoUrl='' (empty string) clears it")
def test_b9_clear_logo_empty_string():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    # First set a value
    seller_session.post(f"{BASE_URL}/seller/storefront", json={"logoUrl": "https://example.com/test.png"})
    
    # Then clear with empty string
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"logoUrl": ""})
    print(f"POST logoUrl='': {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data['branding']['logoUrl'] is None, f"Expected logoUrl=null, got {data['branding']['logoUrl']}"
    print(f"✓ logoUrl cleared to null with empty string")

# =============================================================================
# SCENARIO C: Length limits
# =============================================================================

@test("C1: POST tagline with 200 chars truncates to 140")
def test_c1_tagline_limit():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    long_tagline = "x" * 200
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"tagline": long_tagline})
    print(f"POST long tagline (200 chars): {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    # GET to verify truncation
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    data = resp.json()
    tagline_len = len(data['branding']['tagline'])
    
    assert tagline_len <= 140, f"Expected tagline <= 140 chars, got {tagline_len}"
    print(f"✓ Tagline truncated to {tagline_len} chars (max 140)")

@test("C2: POST about with 3000 chars truncates to 2000")
def test_c2_about_limit():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    long_about = "y" * 3000
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"about": long_about})
    print(f"POST long about (3000 chars): {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    # GET to verify truncation
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    data = resp.json()
    about_len = len(data['branding']['about'])
    
    assert about_len <= 2000, f"Expected about <= 2000 chars, got {about_len}"
    print(f"✓ About truncated to {about_len} chars (max 2000)")

# =============================================================================
# SCENARIO D: Slug + branding in one request
# =============================================================================

@test("D1: POST slug + tagline together")
def test_d1_slug_and_tagline():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    timestamp = int(time.time())
    new_slug = f"nike-india-{timestamp}"
    new_tagline = "Just do it"
    
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={
        "slug": new_slug,
        "tagline": new_tagline
    })
    print(f"POST slug + tagline: {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data['slug'] == new_slug, f"Expected slug '{new_slug}', got '{data['slug']}'"
    assert data['branding']['tagline'] == new_tagline, f"Expected tagline '{new_tagline}', got '{data['branding']['tagline']}'"
    print(f"✓ Both slug and tagline updated: slug={data['slug']}, tagline={data['branding']['tagline']}")

@test("D2: GET after slug+tagline update - both persist")
def test_d2_slug_tagline_persist():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    data = resp.json()
    
    assert "nike-india-" in data['slug'], f"Expected slug to contain 'nike-india-', got '{data['slug']}'"
    assert data['branding']['tagline'] == "Just do it", f"Expected tagline 'Just do it', got '{data['branding']['tagline']}'"
    print(f"✓ Both slug and tagline persisted correctly")

# =============================================================================
# SCENARIO E: Public storefront reflects branding
# =============================================================================

@test("E1: GET /api/store/<slug> as anonymous returns 200")
def test_e1_public_storefront():
    # First get the current slug
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    slug = resp.json()['slug']
    
    # Now access public storefront anonymously
    anon_session = requests.Session()
    resp = anon_session.get(f"{BASE_URL}/store/{slug}")
    print(f"GET /api/store/{slug} (anonymous): {resp.status_code}")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
    
    data = resp.json()
    assert data.get('ok'), f"Expected ok=true: {data}"
    assert 'seller' in data, "Missing 'seller' key"
    assert 'products' in data, "Missing 'products' key"
    print(f"✓ Public storefront accessible anonymously")

@test("E2: Public storefront seller object has branding fields")
def test_e2_public_branding_fields():
    # Get slug
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    slug = resp.json()['slug']
    
    # Access public storefront
    anon_session = requests.Session()
    resp = anon_session.get(f"{BASE_URL}/store/{slug}")
    data = resp.json()
    
    seller = data.get('seller', {})
    print(f"Seller keys: {list(seller.keys())}")
    
    # Check branding fields
    assert 'tagline' in seller, "Missing 'tagline' in seller"
    assert 'about' in seller, "Missing 'about' in seller"
    assert 'logoUrl' in seller, "Missing 'logoUrl' in seller"
    assert 'coverUrl' in seller, "Missing 'coverUrl' in seller"
    
    print(f"✓ All branding fields present in public seller object")
    print(f"  tagline: {seller.get('tagline')}")
    print(f"  about: {seller.get('about', '')[:50]}...")
    print(f"  logoUrl: {seller.get('logoUrl')}")
    print(f"  coverUrl: {seller.get('coverUrl')}")

@test("E3: Public storefront branding matches what was POSTed")
def test_e3_public_branding_matches():
    # Get current branding from seller endpoint
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    seller_data = resp.json()
    slug = seller_data['slug']
    expected_branding = seller_data['branding']
    
    # Get public storefront
    anon_session = requests.Session()
    resp = anon_session.get(f"{BASE_URL}/store/{slug}")
    public_data = resp.json()
    seller = public_data['seller']
    
    # Compare branding fields
    assert seller['tagline'] == expected_branding['tagline'], f"Tagline mismatch"
    assert seller['about'] == expected_branding['about'], f"About mismatch"
    assert seller['logoUrl'] == expected_branding['logoUrl'], f"logoUrl mismatch"
    assert seller['coverUrl'] == expected_branding['coverUrl'], f"coverUrl mismatch"
    
    print(f"✓ Public storefront branding matches seller endpoint")

@test("E4: Cleared fields appear as null (not empty string)")
def test_e4_cleared_fields_null():
    # Clear logoUrl and coverUrl
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    seller_session.post(f"{BASE_URL}/seller/storefront", json={"logoUrl": None, "coverUrl": None})
    
    # Get slug
    resp = seller_session.get(f"{BASE_URL}/seller/storefront")
    slug = resp.json()['slug']
    
    # Check public storefront
    anon_session = requests.Session()
    resp = anon_session.get(f"{BASE_URL}/store/{slug}")
    seller = resp.json()['seller']
    
    assert seller['logoUrl'] is None, f"Expected logoUrl=null, got {seller['logoUrl']}"
    assert seller['coverUrl'] is None, f"Expected coverUrl=null, got {seller['coverUrl']}"
    print(f"✓ Cleared fields appear as null (not empty string)")

# =============================================================================
# SCENARIO F: Regression tests
# =============================================================================

@test("F1: POST slug too short (2 chars) returns 400")
def test_f1_slug_too_short():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "ab"})
    print(f"POST slug='ab': {resp.status_code}")
    assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
    
    data = resp.json()
    assert 'at least 3 characters' in data.get('error', '').lower(), f"Expected length error, got: {data}"
    print(f"✓ Short slug correctly rejected: {data['error']}")

@test("F2: POST reserved slug 'admin' returns 400")
def test_f2_reserved_slug():
    seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
    
    resp = seller_session.post(f"{BASE_URL}/seller/storefront", json={"slug": "admin"})
    print(f"POST slug='admin': {resp.status_code}")
    assert resp.status_code == 400, f"Expected 400, got {resp.status_code}"
    
    data = resp.json()
    assert 'reserved' in data.get('error', '').lower(), f"Expected reserved error, got: {data}"
    print(f"✓ Reserved slug correctly rejected: {data['error']}")

@test("F3: POST as retailer returns 403")
def test_f3_retailer_post_403():
    retailer_session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
    
    resp = retailer_session.post(f"{BASE_URL}/seller/storefront", json={"tagline": "test"})
    print(f"POST as retailer: {resp.status_code}")
    assert resp.status_code == 403, f"Expected 403, got {resp.status_code}"
    print(f"✓ Retailer POST correctly blocked with 403")

@test("F4: GET /api/store/does-not-exist-xyz returns 404")
def test_f4_nonexistent_storefront():
    anon_session = requests.Session()
    resp = anon_session.get(f"{BASE_URL}/store/does-not-exist-xyz")
    print(f"GET nonexistent storefront: {resp.status_code}")
    assert resp.status_code == 404, f"Expected 404, got {resp.status_code}"
    print(f"✓ Nonexistent storefront correctly returns 404")

# =============================================================================
# Run all tests
# =============================================================================

if __name__ == "__main__":
    print("\n" + "="*80)
    print("STOREFRONT BRANDING FIELDS - BACKEND TEST SUITE")
    print("="*80)
    
    # Run all tests
    test_a1_get_shape_manufacturer()
    test_a2_branding_keys()
    test_a3_storefront_path()
    test_a4_anonymous_403()
    test_a5_retailer_403()
    
    test_b1_post_tagline()
    test_b2_tagline_persists()
    test_b3_post_about()
    test_b4_post_logo()
    test_b5_post_cover()
    test_b6_empty_body()
    test_b7_unknown_field()
    test_b8_clear_logo()
    test_b9_clear_logo_empty_string()
    
    test_c1_tagline_limit()
    test_c2_about_limit()
    
    test_d1_slug_and_tagline()
    test_d2_slug_tagline_persist()
    
    test_e1_public_storefront()
    test_e2_public_branding_fields()
    test_e3_public_branding_matches()
    test_e4_cleared_fields_null()
    
    test_f1_slug_too_short()
    test_f2_reserved_slug()
    test_f3_retailer_post_403()
    test_f4_nonexistent_storefront()
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    print(f"Total Tests:  {total_tests}")
    print(f"✅ Passed:    {passed_tests}")
    print(f"❌ Failed:    {failed_tests}")
    print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
    print("="*80)
    
    sys.exit(0 if failed_tests == 0 else 1)
