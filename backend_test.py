#!/usr/bin/env python3
"""
SEC-002 Onboarding Ownership Check - Comprehensive Test Suite
Tests POST /api/onboarding userId attachment and GET /api/onboarding/{id} ownership checks
"""

import requests
import os
import time
import sys
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_CREDS = {"email": "stupidsid", "password": "NYE@2022"}
RETAILER_CREDS = {"email": "demo@procur.in", "password": "Demo@2026"}
SELLER_CREDS = {"email": "seller@procur.in", "password": "Seller@2026"}

def log(msg):
    """Print timestamped log message"""
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}")

def login(email, password):
    """Login and return session with cookies"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password}, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                log(f"✅ Login successful: {email}")
                return session
        log(f"❌ Login failed for {email}: {resp.status_code} {resp.text[:200]}")
        return None
    except Exception as e:
        log(f"❌ Login exception for {email}: {e}")
        return None

def generate_unique_data():
    """Generate unique test data with timestamp"""
    ts = int(time.time())
    return {
        "role": "retailer",
        "name": f"Test User {ts}",
        "email": f"test-onb-{ts}@example.in",
        "mobile": f"9{str(ts)[-9:]}",
        "businessName": f"Test Business {ts}"
    }

def test_scenario_1_owner_can_read():
    """Scenario 1: Owner can read own doc"""
    log("\n=== SCENARIO 1: Owner can read own doc ===")
    
    retailer_session = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
    if not retailer_session:
        return False
    
    try:
        # Create onboarding doc as retailer
        data = generate_unique_data()
        log(f"Creating onboarding doc with data: {data}")
        
        resp = retailer_session.post(f"{API_BASE}/onboarding", json=data, timeout=10)
        log(f"POST /api/onboarding response: {resp.status_code}")
        
        if resp.status_code != 200:
            log(f"❌ Failed to create onboarding doc: {resp.text[:500]}")
            return False
        
        result = resp.json()
        if not result.get('ok'):
            log(f"❌ Create response not ok: {result}")
            return False
        
        doc_id = result.get('id')
        log(f"✅ Created onboarding doc with id: {doc_id}")
        
        # Try to read as same user (owner)
        time.sleep(0.5)  # Small delay to ensure DB write completes
        resp = retailer_session.get(f"{API_BASE}/onboarding/{doc_id}", timeout=10)
        log(f"GET /api/onboarding/{doc_id} response: {resp.status_code}")
        
        if resp.status_code != 200:
            log(f"❌ Owner cannot read own doc: {resp.status_code} {resp.text[:500]}")
            return False
        
        result = resp.json()
        if not result.get('ok'):
            log(f"❌ GET response not ok: {result}")
            return False
        
        doc = result.get('doc', {})
        if doc.get('id') != doc_id:
            log(f"❌ Document ID mismatch: expected {doc_id}, got {doc.get('id')}")
            return False
        
        # Verify userId is set
        if not doc.get('userId'):
            log(f"❌ Document userId is null or missing: {doc.get('userId')}")
            return False
        
        log(f"✅ Owner can read own doc. userId: {doc.get('userId')}")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 1: {e}")
        return False

def test_scenario_2_non_owner_blocked():
    """Scenario 2: Non-owner blocked"""
    log("\n=== SCENARIO 2: Non-owner blocked ===")
    
    retailer_session = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
    seller_session = login(SELLER_CREDS['email'], SELLER_CREDS['password'])
    
    if not retailer_session or not seller_session:
        return False
    
    try:
        # Create doc as retailer
        data = generate_unique_data()
        resp = retailer_session.post(f"{API_BASE}/onboarding", json=data, timeout=10)
        
        if resp.status_code != 200:
            log(f"❌ Failed to create doc: {resp.status_code}")
            return False
        
        doc_id = resp.json().get('id')
        log(f"Created doc as retailer: {doc_id}")
        
        # Try to read as seller (different user)
        time.sleep(0.5)
        resp = seller_session.get(f"{API_BASE}/onboarding/{doc_id}", timeout=10)
        log(f"GET /api/onboarding/{doc_id} as seller: {resp.status_code}")
        
        if resp.status_code != 403:
            log(f"❌ Expected 403, got {resp.status_code}: {resp.text[:500]}")
            return False
        
        log(f"✅ Non-owner correctly blocked with 403")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 2: {e}")
        return False

def test_scenario_3_anonymous_blocked():
    """Scenario 3: Anonymous blocked"""
    log("\n=== SCENARIO 3: Anonymous blocked ===")
    
    retailer_session = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
    if not retailer_session:
        return False
    
    try:
        # Create doc as retailer
        data = generate_unique_data()
        resp = retailer_session.post(f"{API_BASE}/onboarding", json=data, timeout=10)
        
        if resp.status_code != 200:
            log(f"❌ Failed to create doc: {resp.status_code}")
            return False
        
        doc_id = resp.json().get('id')
        log(f"Created doc: {doc_id}")
        
        # Try to read as anonymous (no cookies)
        time.sleep(0.5)
        anon_session = requests.Session()
        resp = anon_session.get(f"{API_BASE}/onboarding/{doc_id}", timeout=10)
        log(f"GET /api/onboarding/{doc_id} as anonymous: {resp.status_code}")
        
        if resp.status_code != 401:
            log(f"❌ Expected 401, got {resp.status_code}: {resp.text[:500]}")
            return False
        
        log(f"✅ Anonymous correctly blocked with 401")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 3: {e}")
        return False

def test_scenario_4_admin_can_read():
    """Scenario 4: Admin can read anyone's doc"""
    log("\n=== SCENARIO 4: Admin can read anyone's doc ===")
    
    retailer_session = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
    admin_session = login(ADMIN_CREDS['email'], ADMIN_CREDS['password'])
    
    if not retailer_session or not admin_session:
        return False
    
    try:
        # Create doc as retailer
        data = generate_unique_data()
        resp = retailer_session.post(f"{API_BASE}/onboarding", json=data, timeout=10)
        
        if resp.status_code != 200:
            log(f"❌ Failed to create doc: {resp.status_code}")
            return False
        
        doc_id = resp.json().get('id')
        log(f"Created doc as retailer: {doc_id}")
        
        # Try to read as admin
        time.sleep(0.5)
        resp = admin_session.get(f"{API_BASE}/onboarding/{doc_id}", timeout=10)
        log(f"GET /api/onboarding/{doc_id} as admin: {resp.status_code}")
        
        if resp.status_code != 200:
            log(f"❌ Admin cannot read doc: {resp.status_code} {resp.text[:500]}")
            return False
        
        result = resp.json()
        if not result.get('ok'):
            log(f"❌ GET response not ok: {result}")
            return False
        
        log(f"✅ Admin can read anyone's doc")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 4: {e}")
        return False

def test_scenario_5_userid_spoofing_prevented():
    """Scenario 5: UserID spoofing prevented"""
    log("\n=== SCENARIO 5: UserID spoofing prevented ===")
    
    retailer_session = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
    if not retailer_session:
        return False
    
    try:
        # Try to create doc with spoofed userId
        data = generate_unique_data()
        data['userId'] = 'pretend-to-be-someone-else'
        
        log(f"Attempting to create doc with spoofed userId: {data['userId']}")
        resp = retailer_session.post(f"{API_BASE}/onboarding", json=data, timeout=10)
        
        if resp.status_code != 200:
            log(f"❌ Failed to create doc: {resp.status_code}")
            return False
        
        doc_id = resp.json().get('id')
        log(f"Created doc: {doc_id}")
        
        # Read back and verify userId is NOT the spoofed value
        time.sleep(0.5)
        resp = retailer_session.get(f"{API_BASE}/onboarding/{doc_id}", timeout=10)
        
        if resp.status_code != 200:
            log(f"❌ Cannot read doc: {resp.status_code}")
            return False
        
        result = resp.json()
        doc = result.get('doc', {})
        actual_user_id = doc.get('userId')
        
        if actual_user_id == 'pretend-to-be-someone-else':
            log(f"❌ SECURITY BUG: Spoofed userId was accepted! userId: {actual_user_id}")
            return False
        
        if not actual_user_id:
            log(f"❌ userId is null (should be retailer's real userId)")
            return False
        
        log(f"✅ UserID spoofing prevented. Real userId: {actual_user_id}")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 5: {e}")
        return False

def test_scenario_6_anonymous_write_allowed():
    """Scenario 6: Anonymous write still allowed (get-started flow)"""
    log("\n=== SCENARIO 6: Anonymous write still allowed ===")
    
    try:
        # Create doc as anonymous (no cookies)
        anon_session = requests.Session()
        data = generate_unique_data()
        
        log(f"Creating doc as anonymous")
        resp = anon_session.post(f"{API_BASE}/onboarding", json=data, timeout=10)
        log(f"POST /api/onboarding as anonymous: {resp.status_code}")
        
        if resp.status_code != 200:
            log(f"❌ Anonymous write blocked: {resp.status_code} {resp.text[:500]}")
            return False
        
        result = resp.json()
        if not result.get('ok'):
            log(f"❌ Response not ok: {result}")
            return False
        
        doc_id = result.get('id')
        if not doc_id:
            log(f"❌ No id in response: {result}")
            return False
        
        log(f"✅ Anonymous write allowed. Doc id: {doc_id}")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 6: {e}")
        return False

def test_scenario_7_missing_doc():
    """Scenario 7: Missing doc returns 404"""
    log("\n=== SCENARIO 7: Missing doc returns 404 ===")
    
    admin_session = login(ADMIN_CREDS['email'], ADMIN_CREDS['password'])
    retailer_session = login(RETAILER_CREDS['email'], RETAILER_CREDS['password'])
    
    if not admin_session or not retailer_session:
        return False
    
    try:
        fake_id = "does-not-exist-uuid-12345"
        
        # Try as admin (should get 404)
        resp = admin_session.get(f"{API_BASE}/onboarding/{fake_id}", timeout=10)
        log(f"GET /api/onboarding/{fake_id} as admin: {resp.status_code}")
        
        if resp.status_code != 404:
            log(f"❌ Expected 404 for admin, got {resp.status_code}")
            return False
        
        # Try as retailer (403 or 401 acceptable since they're not owner)
        resp = retailer_session.get(f"{API_BASE}/onboarding/{fake_id}", timeout=10)
        log(f"GET /api/onboarding/{fake_id} as retailer: {resp.status_code}")
        
        if resp.status_code not in [401, 403, 404]:
            log(f"⚠️  Expected 401/403/404 for retailer, got {resp.status_code}")
        
        log(f"✅ Missing doc returns 404 for admin")
        return True
        
    except Exception as e:
        log(f"❌ Exception in scenario 7: {e}")
        return False

def main():
    """Run all test scenarios"""
    log("=" * 80)
    log("SEC-002 ONBOARDING OWNERSHIP CHECK - COMPREHENSIVE TEST SUITE")
    log("=" * 80)
    log(f"Base URL: {BASE_URL}")
    log(f"API Base: {API_BASE}")
    
    results = {}
    
    # Run all scenarios
    results['Scenario 1: Owner can read own doc'] = test_scenario_1_owner_can_read()
    results['Scenario 2: Non-owner blocked'] = test_scenario_2_non_owner_blocked()
    results['Scenario 3: Anonymous blocked'] = test_scenario_3_anonymous_blocked()
    results['Scenario 4: Admin can read anyone\'s'] = test_scenario_4_admin_can_read()
    results['Scenario 5: UserID spoofing prevented'] = test_scenario_5_userid_spoofing_prevented()
    results['Scenario 6: Anonymous write allowed'] = test_scenario_6_anonymous_write_allowed()
    results['Scenario 7: Missing doc returns 404'] = test_scenario_7_missing_doc()
    
    # Summary
    log("\n" + "=" * 80)
    log("TEST SUMMARY")
    log("=" * 80)
    
    passed = 0
    failed = 0
    
    for scenario, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        log(f"{status} - {scenario}")
        if result:
            passed += 1
        else:
            failed += 1
    
    log("\n" + "=" * 80)
    log(f"TOTAL: {passed}/{len(results)} tests passed")
    log("=" * 80)
    
    if failed > 0:
        log(f"\n❌ {failed} test(s) FAILED")
        sys.exit(1)
    else:
        log("\n✅ ALL TESTS PASSED")
        sys.exit(0)

if __name__ == "__main__":
    main()
