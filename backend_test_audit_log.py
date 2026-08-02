#!/usr/bin/env python3
"""
Admin Activity Audit Log Backend Tests
=======================================
Tests the newly-added Admin Activity Audit Log feature:
1. Audit log READ endpoint — GET /api/admin/audit-log
2. Audit WRITES — verify sensitive admin actions create audit entries
"""

import requests
import json
import os
from datetime import datetime, timedelta

# Load base URL from .env
def load_env():
    env = {}
    with open('/app/.env', 'r') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, value = line.split('=', 1)
                env[key] = value
    return env

env = load_env()
BASE_URL = env.get('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_URL = f"{BASE_URL}/api"

print(f"🔗 Base URL: {BASE_URL}")
print(f"🔗 API URL: {API_URL}\n")

# Test credentials
ADMIN_CREDS = {"username": "stupidsid", "password": "NYE@2022"}
SELLER_CREDS = {"email": "seller@procur.in", "password": "Seller@2026"}
RETAILER_CREDS = {"email": "demo@procur.in", "password": "Demo@2026"}

# Test counters
tests_passed = 0
tests_failed = 0

def test(name, condition, details=""):
    global tests_passed, tests_failed
    if condition:
        tests_passed += 1
        print(f"✅ {name}")
        if details:
            print(f"   {details}")
    else:
        tests_failed += 1
        print(f"❌ {name}")
        if details:
            print(f"   {details}")

print("=" * 80)
print("ADMIN ACTIVITY AUDIT LOG BACKEND TESTS")
print("=" * 80)

# ============================================================================
# SETUP: Login sessions
# ============================================================================
print("\n📋 SETUP: Creating login sessions...")

admin_session = requests.Session()
seller_session = requests.Session()
retailer_session = requests.Session()
anon_session = requests.Session()

# Admin login
try:
    r = admin_session.post(f"{API_URL}/admin/auth/login", json=ADMIN_CREDS)
    test("Admin login", r.status_code == 200, f"Status: {r.status_code}")
    if r.status_code == 200:
        print(f"   Admin cookies: {list(admin_session.cookies.keys())}")
except Exception as e:
    test("Admin login", False, f"Exception: {e}")

# Seller login
try:
    r = seller_session.post(f"{API_URL}/auth/login", json=SELLER_CREDS)
    test("Seller login", r.status_code == 200, f"Status: {r.status_code}")
except Exception as e:
    test("Seller login", False, f"Exception: {e}")

# Retailer login
try:
    r = retailer_session.post(f"{API_URL}/auth/login", json=RETAILER_CREDS)
    test("Retailer login", r.status_code == 200, f"Status: {r.status_code}")
except Exception as e:
    test("Retailer login", False, f"Exception: {e}")

# ============================================================================
# TEST 1: READ ENDPOINT - Admin success (200)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 1: GET /api/admin/audit-log - Admin Success (200)")
print("=" * 80)

try:
    r = admin_session.get(f"{API_URL}/admin/audit-log")
    data = r.json() if r.status_code == 200 else {}
    
    test("1.1 Admin GET returns 200", r.status_code == 200, f"Status: {r.status_code}")
    test("1.2 Response has ok:true", data.get('ok') == True, f"ok: {data.get('ok')}")
    test("1.3 Response has items array", isinstance(data.get('items'), list), f"items type: {type(data.get('items'))}")
    test("1.4 Response has total", 'total' in data, f"total: {data.get('total')}")
    test("1.5 Response has page", 'page' in data, f"page: {data.get('page')}")
    test("1.6 Response has limit", 'limit' in data, f"limit: {data.get('limit')}")
    test("1.7 Response has actions array", isinstance(data.get('actions'), list), f"actions type: {type(data.get('actions'))}")
    
    # Check item structure if items exist
    if data.get('items') and len(data['items']) > 0:
        item = data['items'][0]
        required_fields = ['id', 'at', 'action', 'actorId', 'actorName', 'actorRole', 'entity', 'entityId', 'summary', 'ip', 'ua']
        for field in required_fields:
            test(f"1.8 Item has '{field}' field", field in item, f"{field}: {item.get(field)}")
        print(f"   Sample item: {json.dumps(item, indent=2)[:300]}...")
    else:
        print("   ⚠️  No audit log items found (this is OK if it's a fresh DB)")
        
except Exception as e:
    test("1.1 Admin GET returns 200", False, f"Exception: {e}")

# ============================================================================
# TEST 2: READ ENDPOINT - Seller blocked (403)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 2: GET /api/admin/audit-log - Seller Blocked (403)")
print("=" * 80)

try:
    r = seller_session.get(f"{API_URL}/admin/audit-log")
    test("2.1 Seller GET returns 403", r.status_code == 403, f"Status: {r.status_code}")
    data = r.json() if r.status_code == 403 else {}
    test("2.2 Response has error message", 'error' in data, f"error: {data.get('error')}")
except Exception as e:
    test("2.1 Seller GET returns 403", False, f"Exception: {e}")

# ============================================================================
# TEST 3: READ ENDPOINT - Retailer blocked (403)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 3: GET /api/admin/audit-log - Retailer Blocked (403)")
print("=" * 80)

try:
    r = retailer_session.get(f"{API_URL}/admin/audit-log")
    test("3.1 Retailer GET returns 403", r.status_code == 403, f"Status: {r.status_code}")
    data = r.json() if r.status_code == 403 else {}
    test("3.2 Response has error message", 'error' in data, f"error: {data.get('error')}")
except Exception as e:
    test("3.1 Retailer GET returns 403", False, f"Exception: {e}")

# ============================================================================
# TEST 4: READ ENDPOINT - Anonymous blocked (403)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 4: GET /api/admin/audit-log - Anonymous Blocked (403)")
print("=" * 80)

try:
    r = anon_session.get(f"{API_URL}/admin/audit-log")
    test("4.1 Anonymous GET returns 403", r.status_code == 403, f"Status: {r.status_code}")
except Exception as e:
    test("4.1 Anonymous GET returns 403", False, f"Exception: {e}")

# ============================================================================
# TEST 5: QUERY PARAMS - Pagination (page, limit)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 5: Query Params - Pagination (?page=1&limit=5)")
print("=" * 80)

try:
    r = admin_session.get(f"{API_URL}/admin/audit-log?page=1&limit=5")
    data = r.json() if r.status_code == 200 else {}
    
    test("5.1 Pagination returns 200", r.status_code == 200, f"Status: {r.status_code}")
    test("5.2 Response echoes page=1", data.get('page') == 1, f"page: {data.get('page')}")
    test("5.3 Response echoes limit=5", data.get('limit') == 5, f"limit: {data.get('limit')}")
    test("5.4 Items count <= 5", len(data.get('items', [])) <= 5, f"items count: {len(data.get('items', []))}")
except Exception as e:
    test("5.1 Pagination returns 200", False, f"Exception: {e}")

# ============================================================================
# TEST 6: QUERY PARAMS - Filter by action
# ============================================================================
print("\n" + "=" * 80)
print("TEST 6: Query Params - Filter by action (?action=admin.login.success)")
print("=" * 80)

try:
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.login.success")
    data = r.json() if r.status_code == 200 else {}
    
    test("6.1 Action filter returns 200", r.status_code == 200, f"Status: {r.status_code}")
    
    # Verify all items have the correct action
    items = data.get('items', [])
    if items:
        all_match = all(item.get('action') == 'admin.login.success' for item in items)
        test("6.2 All items have action=admin.login.success", all_match, f"Checked {len(items)} items")
        print(f"   Found {len(items)} admin.login.success entries")
    else:
        print("   ⚠️  No admin.login.success entries found (this is OK if it's a fresh DB)")
except Exception as e:
    test("6.1 Action filter returns 200", False, f"Exception: {e}")

# ============================================================================
# TEST 7: QUERY PARAMS - Free text search (?q=stupidsid)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 7: Query Params - Free text search (?q=stupidsid)")
print("=" * 80)

try:
    r = admin_session.get(f"{API_URL}/admin/audit-log?q=stupidsid")
    data = r.json() if r.status_code == 200 else {}
    
    test("7.1 Text search returns 200", r.status_code == 200, f"Status: {r.status_code}")
    
    # Verify items contain the search term (case-insensitive)
    items = data.get('items', [])
    if items:
        matches = []
        for item in items:
            searchable = f"{item.get('summary', '')} {item.get('actorName', '')} {item.get('action', '')}".lower()
            if 'stupidsid' in searchable:
                matches.append(item)
        test("7.2 Items contain search term", len(matches) > 0, f"Found {len(matches)} matching items")
    else:
        print("   ⚠️  No items found (this is OK if it's a fresh DB)")
except Exception as e:
    test("7.1 Text search returns 200", False, f"Exception: {e}")

# ============================================================================
# TEST 8: QUERY PARAMS - Date range (?from=...&to=...)
# ============================================================================
print("\n" + "=" * 80)
print("TEST 8: Query Params - Date range (?from=yesterday&to=tomorrow)")
print("=" * 80)

try:
    yesterday = (datetime.utcnow() - timedelta(days=1)).strftime('%Y-%m-%d')
    tomorrow = (datetime.utcnow() + timedelta(days=1)).strftime('%Y-%m-%d')
    
    r = admin_session.get(f"{API_URL}/admin/audit-log?from={yesterday}&to={tomorrow}")
    data = r.json() if r.status_code == 200 else {}
    
    test("8.1 Date range returns 200", r.status_code == 200, f"Status: {r.status_code}")
    
    # Verify items are within date range
    items = data.get('items', [])
    if items:
        from_dt = datetime.fromisoformat(yesterday + 'T00:00:00+00:00')
        to_dt = datetime.fromisoformat(tomorrow + 'T23:59:59+00:00')
        
        in_range = []
        for item in items:
            item_dt = datetime.fromisoformat(item.get('at', '').replace('Z', '+00:00'))
            if from_dt <= item_dt <= to_dt:
                in_range.append(item)
        
        test("8.2 Items within date range", len(in_range) == len(items), 
             f"{len(in_range)}/{len(items)} items in range")
    else:
        print("   ⚠️  No items found in date range")
except Exception as e:
    test("8.1 Date range returns 200", False, f"Exception: {e}")

# ============================================================================
# TEST 9: AUDIT WRITE - Successful admin login
# ============================================================================
print("\n" + "=" * 80)
print("TEST 9: AUDIT WRITE - Successful admin login")
print("=" * 80)

try:
    # Get current total count
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.login.success")
    data_before = r.json() if r.status_code == 200 else {}
    total_before = data_before.get('total', 0)
    print(f"   Total before: {total_before}")
    
    # Perform a new admin login
    new_admin_session = requests.Session()
    r = new_admin_session.post(f"{API_URL}/admin/auth/login", json=ADMIN_CREDS)
    test("9.1 New admin login successful", r.status_code == 200, f"Status: {r.status_code}")
    
    # Get new total count
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.login.success")
    data_after = r.json() if r.status_code == 200 else {}
    total_after = data_after.get('total', 0)
    print(f"   Total after: {total_after}")
    
    test("9.2 Audit log count increased", total_after > total_before, 
         f"Before: {total_before}, After: {total_after}")
    
    # Verify the newest entry
    if data_after.get('items') and len(data_after['items']) > 0:
        newest = data_after['items'][0]
        test("9.3 Newest entry has action=admin.login.success", 
             newest.get('action') == 'admin.login.success',
             f"action: {newest.get('action')}")
        test("9.4 Newest entry has status=success", 
             newest.get('status') == 'success',
             f"status: {newest.get('status')}")
        test("9.5 Newest entry has actorRole=admin", 
             newest.get('actorRole') == 'admin',
             f"actorRole: {newest.get('actorRole')}")
        print(f"   Summary: {newest.get('summary')}")
except Exception as e:
    test("9.1 New admin login successful", False, f"Exception: {e}")

# ============================================================================
# TEST 10: AUDIT WRITE - Failed admin login
# ============================================================================
print("\n" + "=" * 80)
print("TEST 10: AUDIT WRITE - Failed admin login (wrong password)")
print("=" * 80)

try:
    # Get current total count
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.login.failed")
    data_before = r.json() if r.status_code == 200 else {}
    total_before = data_before.get('total', 0)
    print(f"   Total before: {total_before}")
    
    # Attempt login with wrong password
    failed_session = requests.Session()
    r = failed_session.post(f"{API_URL}/admin/auth/login", 
                           json={"username": "stupidsid", "password": "WrongPassword123"})
    test("10.1 Failed login returns 401", r.status_code == 401, f"Status: {r.status_code}")
    
    # Get new total count
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.login.failed")
    data_after = r.json() if r.status_code == 200 else {}
    total_after = data_after.get('total', 0)
    print(f"   Total after: {total_after}")
    
    test("10.2 Audit log count increased", total_after > total_before,
         f"Before: {total_before}, After: {total_after}")
    
    # Verify the newest entry
    if data_after.get('items') and len(data_after['items']) > 0:
        newest = data_after['items'][0]
        test("10.3 Newest entry has action=admin.login.failed",
             newest.get('action') == 'admin.login.failed',
             f"action: {newest.get('action')}")
        test("10.4 Newest entry has status=failure",
             newest.get('status') == 'failure',
             f"status: {newest.get('status')}")
        test("10.5 ActorName contains attempted username",
             'stupidsid' in str(newest.get('actorName', '')).lower() or 
             'stupidsid' in str(newest.get('summary', '')).lower(),
             f"actorName: {newest.get('actorName')}, summary: {newest.get('summary')}")
        print(f"   Summary: {newest.get('summary')}")
except Exception as e:
    test("10.1 Failed login returns 401", False, f"Exception: {e}")

# ============================================================================
# TEST 11: AUDIT WRITE - Update platform settings
# ============================================================================
print("\n" + "=" * 80)
print("TEST 11: AUDIT WRITE - Update platform settings")
print("=" * 80)

try:
    # Get current total count
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.settings.update")
    data_before = r.json() if r.status_code == 200 else {}
    total_before = data_before.get('total', 0)
    print(f"   Total before: {total_before}")
    
    # Update platform settings
    settings_body = {"platformFeeInr": 49, "handlingFeeInr": 9}
    r = admin_session.post(f"{API_URL}/admin/settings", json=settings_body)
    
    if r.status_code == 200:
        test("11.1 Settings update successful", True, f"Status: {r.status_code}")
        
        # Get new total count
        r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.settings.update")
        data_after = r.json() if r.status_code == 200 else {}
        total_after = data_after.get('total', 0)
        print(f"   Total after: {total_after}")
        
        test("11.2 Audit log count increased", total_after > total_before,
             f"Before: {total_before}, After: {total_after}")
        
        # Verify the newest entry
        if data_after.get('items') and len(data_after['items']) > 0:
            newest = data_after['items'][0]
            test("11.3 Newest entry has action=admin.settings.update",
                 newest.get('action') == 'admin.settings.update',
                 f"action: {newest.get('action')}")
            print(f"   Summary: {newest.get('summary')}")
    elif r.status_code == 400:
        # Settings update failed (validation error) - no audit entry should be created
        test("11.1 Settings update failed (validation)", True, f"Status: {r.status_code}")
        
        # Get new total count
        r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.settings.update")
        data_after = r.json() if r.status_code == 200 else {}
        total_after = data_after.get('total', 0)
        
        test("11.2 No audit entry for failed update", total_after == total_before,
             f"Before: {total_before}, After: {total_after}")
        print("   ✓ Correctly did not create audit entry for failed update")
    else:
        test("11.1 Settings update", False, f"Unexpected status: {r.status_code}")
except Exception as e:
    test("11.1 Settings update", False, f"Exception: {e}")

# ============================================================================
# TEST 12: CROSS-CHECK - Password field never logged
# ============================================================================
print("\n" + "=" * 80)
print("TEST 12: CROSS-CHECK - Password field never logged")
print("=" * 80)

try:
    # Get all audit logs
    r = admin_session.get(f"{API_URL}/admin/audit-log?limit=200")
    data = r.json() if r.status_code == 200 else {}
    
    items = data.get('items', [])
    password_found = False
    
    for item in items:
        # Check all fields for password
        item_str = json.dumps(item).lower()
        if 'password' in item_str and 'reset_password' not in item_str:
            # Check if it's actually a password value (not just the word "password" in action names)
            if any(pwd in item_str for pwd in ['nye@2022', 'demo@2026', 'seller@2026', 'wrongpassword']):
                password_found = True
                print(f"   ⚠️  Found password in item: {item.get('id')}")
                break
    
    test("12.1 No password values in audit logs", not password_found,
         f"Checked {len(items)} items")
except Exception as e:
    test("12.1 No password values in audit logs", False, f"Exception: {e}")

# ============================================================================
# TEST 13: CROSS-CHECK - actorRole present for admin actions
# ============================================================================
print("\n" + "=" * 80)
print("TEST 13: CROSS-CHECK - actorRole present for admin actions")
print("=" * 80)

try:
    # Get admin login entries
    r = admin_session.get(f"{API_URL}/admin/audit-log?action=admin.login.success&limit=10")
    data = r.json() if r.status_code == 200 else {}
    
    items = data.get('items', [])
    if items:
        all_have_role = all(item.get('actorRole') == 'admin' for item in items)
        test("13.1 All admin login entries have actorRole=admin", all_have_role,
             f"Checked {len(items)} items")
        
        # Check for presence of actorRole field
        all_have_field = all('actorRole' in item for item in items)
        test("13.2 All entries have actorRole field", all_have_field,
             f"Checked {len(items)} items")
    else:
        print("   ⚠️  No admin login entries found")
except Exception as e:
    test("13.1 All admin login entries have actorRole=admin", False, f"Exception: {e}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "=" * 80)
print("TEST SUMMARY")
print("=" * 80)
print(f"✅ Passed: {tests_passed}")
print(f"❌ Failed: {tests_failed}")
print(f"📊 Total:  {tests_passed + tests_failed}")
print(f"📈 Success Rate: {(tests_passed / (tests_passed + tests_failed) * 100):.1f}%")
print("=" * 80)

if tests_failed == 0:
    print("\n🎉 ALL TESTS PASSED!")
else:
    print(f"\n⚠️  {tests_failed} TEST(S) FAILED")

exit(0 if tests_failed == 0 else 1)
