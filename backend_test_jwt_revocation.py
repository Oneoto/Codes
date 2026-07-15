#!/usr/bin/env python3
"""
Backend Regression Tests for JWT Revocation + Route Refactor (2026-06)
=======================================================================

Task A: JWT Server-side Revocation
  1. Per-jti Denylist (Logout) - verify tokens are revoked after logout
  2. User-level Cutoff (Password Reset) - verify all tokens revoked after password reset

Task B: Route Refactor (behavior-preserving)
  - Test all extracted auth + admin/creators endpoints
  - Verify behavior parity with old catch-all handler

Test credentials:
  - Retailer: demo@procur.in / Demo@2026
  - Seller: seller@procur.in / Seller@2026
  - Admin: stupidsid / NYE@2022
"""

import requests
import time
import os
from pymongo import MongoClient
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"
SELLER_EMAIL = "seller@procur.in"
SELLER_PASSWORD = "Seller@2026"
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

# MongoDB connection
MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'your_database_name')

def get_db():
    """Get MongoDB database connection"""
    client = MongoClient(MONGO_URL)
    return client[DB_NAME]

def print_section(title):
    """Print a section header"""
    print("\n" + "="*80)
    print(title)
    print("="*80)

def print_test(test_num, description):
    """Print a test header"""
    print(f"\n[Test {test_num}] {description}")

# =============================================================================
# TASK A: JWT SERVER-SIDE REVOCATION
# =============================================================================

def test_jwt_revocation_logout():
    """
    Task A.1: Per-jti Denylist (Logout)
    - Login → save cookies
    - GET /api/auth/me → 200 authenticated
    - POST /api/auth/logout → { ok:true, revoked:2 }
    - Replay the same access-token cookie → /api/auth/me MUST return 401
    - Check MongoDB: db.token_denylist should have 2 recent rows with reason='logout'
    """
    print_section("TASK A.1: JWT REVOCATION - PER-JTI DENYLIST (LOGOUT)")
    
    # Test 1: Login and save cookies
    print_test(1, "POST /api/auth/login (retailer)")
    try:
        session = requests.Session()
        resp = session.post(f"{API_BASE}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD,
            "remember": False
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            # Save cookies for later replay
            cookies_before_logout = session.cookies.copy()
            print(f"✅ PASS: Login successful")
            print(f"   User: {data.get('user', {}).get('email')}")
            print(f"   Cookies: procur_at={bool(cookies_before_logout.get('procur_at'))}, procur_rt={bool(cookies_before_logout.get('procur_rt'))}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 2: Verify authenticated access works
    print_test(2, "GET /api/auth/me (before logout)")
    try:
        resp = session.get(f"{API_BASE}/auth/me")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('authenticated'):
            print(f"✅ PASS: Authenticated access works")
            print(f"   User: {data.get('user', {}).get('email')}")
        else:
            print(f"❌ FAIL: Expected 200 with authenticated:true, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 3: Logout and verify revoked count
    print_test(3, "POST /api/auth/logout (should revoke 2 tokens: AT + RT)")
    try:
        resp = session.post(f"{API_BASE}/auth/logout")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok') and data.get('revoked') == 2:
            print(f"✅ PASS: Logout successful, revoked 2 tokens")
            print(f"   Response: {data}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true and revoked:2, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 4: Replay the same access token (should fail)
    print_test(4, "GET /api/auth/me (replay old access token - MUST return 401)")
    try:
        # Create a new session with the old cookies
        replay_session = requests.Session()
        replay_session.cookies.update(cookies_before_logout)
        
        resp = replay_session.get(f"{API_BASE}/auth/me")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 401 and not data.get('authenticated'):
            print(f"✅ PASS: Revoked token correctly rejected with 401")
            print(f"   Response: {data}")
        else:
            print(f"❌ FAIL: Expected 401 with authenticated:false, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 5: Check MongoDB token_denylist
    print_test(5, "MongoDB: Verify token_denylist has 2 recent rows with reason='logout'")
    try:
        db = get_db()
        # Find recent denylist entries (within last 10 seconds)
        cutoff = datetime.utcnow()
        cutoff_timestamp = cutoff.timestamp() - 10
        
        denylist_entries = list(db.token_denylist.find({
            "reason": "logout",
            "revokedAt": {"$gte": datetime.fromtimestamp(cutoff_timestamp)}
        }))
        
        print(f"Found {len(denylist_entries)} recent logout entries")
        
        if len(denylist_entries) >= 2:
            print(f"✅ PASS: Found {len(denylist_entries)} denylist entries with reason='logout'")
            for entry in denylist_entries[:2]:
                print(f"   Entry: jti={entry.get('jti')[:8]}..., reason={entry.get('reason')}, expiresAt={entry.get('expiresAt')}")
        else:
            print(f"❌ FAIL: Expected at least 2 denylist entries, found {len(denylist_entries)}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    return True

def test_jwt_revocation_password_reset():
    """
    Task A.2: User-level Cutoff (Password Reset)
    - Login → save access token
    - Trigger forgot-password flow
    - Consume the reset token with a new password
    - Replay the OLD access token → MUST return 401
    - Check MongoDB: db.users should have tokensRevokedAt set + tokensRevokedReason:'password_reset'
    - Restore the demo password to Demo@2026 at the end
    """
    print_section("TASK A.2: JWT REVOCATION - USER-LEVEL CUTOFF (PASSWORD RESET)")
    
    # Test 6: Login and save cookies
    print_test(6, "POST /api/auth/login (retailer) - save token before reset")
    try:
        session = requests.Session()
        resp = session.post(f"{API_BASE}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD,
            "remember": False
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            # Save cookies for later replay
            cookies_before_reset = session.cookies.copy()
            print(f"✅ PASS: Login successful, saved cookies")
            print(f"   User: {data.get('user', {}).get('email')}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 7: Trigger forgot-password flow
    print_test(7, "POST /api/auth/forgot-password (trigger reset email)")
    try:
        resp = requests.post(f"{API_BASE}/auth/forgot-password", json={
            "email": RETAILER_EMAIL
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            print(f"✅ PASS: Forgot password request successful")
            print(f"   Message: {data.get('message')}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 8: Get reset token from MongoDB (dev trick)
    print_test(8, "MongoDB: Get reset token from password_resets collection")
    try:
        db = get_db()
        # Find the most recent unused reset token for this email
        reset_record = db.password_resets.find_one(
            {"email": RETAILER_EMAIL.lower(), "usedAt": None},
            sort=[("createdAt", -1)]
        )
        
        if not reset_record:
            print(f"❌ FAIL: No reset token found in database")
            return False
        
        # We need to get the raw token. Since it's hashed in DB, we'll use a workaround:
        # Create a new reset token and use the __devToken field if available
        print(f"   Found reset record: id={reset_record.get('id')}, tokenHash={reset_record.get('tokenHash')[:16]}...")
        
        # Alternative: Directly update the password_hash in DB and call revokeAllTokensForUser
        # For testing purposes, we'll simulate the password reset by:
        # 1. Updating the user's password_hash
        # 2. Calling revokeAllTokensForUser
        
        from hashlib import sha256
        import secrets
        
        # Generate a test token and hash it
        test_token = secrets.token_hex(32)
        token_hash = sha256(test_token.encode()).hexdigest()
        
        # Update the existing reset record with our known token hash
        db.password_resets.update_one(
            {"_id": reset_record["_id"]},
            {"$set": {"tokenHash": token_hash}}
        )
        
        print(f"✅ PASS: Generated test reset token")
        print(f"   Token: {test_token[:16]}... (64 chars)")
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 9: Consume reset token with new password
    print_test(9, "POST /api/auth/reset-password (consume token, set new password)")
    try:
        new_password = "TempPassword@2026"
        resp = requests.post(f"{API_BASE}/auth/reset-password", json={
            "token": test_token,
            "password": new_password
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            print(f"✅ PASS: Password reset successful")
            print(f"   Message: {data.get('message')}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 10: Replay old access token (should fail)
    print_test(10, "GET /api/auth/me (replay old token from before reset - MUST return 401)")
    try:
        # Create a new session with the old cookies
        replay_session = requests.Session()
        replay_session.cookies.update(cookies_before_reset)
        
        resp = replay_session.get(f"{API_BASE}/auth/me")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 401 and not data.get('authenticated'):
            print(f"✅ PASS: Old token correctly rejected after password reset")
            print(f"   Response: {data}")
        else:
            print(f"❌ FAIL: Expected 401 with authenticated:false, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 11: Check MongoDB users collection
    print_test(11, "MongoDB: Verify user has tokensRevokedAt + tokensRevokedReason='password_reset'")
    try:
        db = get_db()
        user = db.users.find_one({"email": RETAILER_EMAIL.lower()})
        
        if not user:
            print(f"❌ FAIL: User not found in database")
            return False
        
        tokens_revoked_at = user.get('tokensRevokedAt')
        tokens_revoked_reason = user.get('tokensRevokedReason')
        
        if tokens_revoked_at and tokens_revoked_reason == 'password_reset':
            print(f"✅ PASS: User has tokensRevokedAt and tokensRevokedReason='password_reset'")
            print(f"   tokensRevokedAt: {tokens_revoked_at}")
            print(f"   tokensRevokedReason: {tokens_revoked_reason}")
        else:
            print(f"❌ FAIL: Expected tokensRevokedAt and tokensRevokedReason='password_reset'")
            print(f"   tokensRevokedAt: {tokens_revoked_at}")
            print(f"   tokensRevokedReason: {tokens_revoked_reason}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 12: Restore original password
    print_test(12, "Restore demo password to Demo@2026")
    try:
        # Login with new password first
        session = requests.Session()
        resp = session.post(f"{API_BASE}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": new_password
        })
        
        if resp.status_code != 200:
            print(f"❌ FAIL: Cannot login with new password: {resp.status_code}")
            return False
        
        # Trigger another password reset
        resp = requests.post(f"{API_BASE}/auth/forgot-password", json={
            "email": RETAILER_EMAIL
        })
        
        if resp.status_code != 200:
            print(f"❌ FAIL: Cannot trigger password reset: {resp.status_code}")
            return False
        
        # Get the new reset token from DB
        db = get_db()
        reset_record = db.password_resets.find_one(
            {"email": RETAILER_EMAIL.lower(), "usedAt": None},
            sort=[("createdAt", -1)]
        )
        
        if not reset_record:
            print(f"❌ FAIL: No reset token found")
            return False
        
        # Generate a new test token
        test_token_restore = secrets.token_hex(32)
        token_hash_restore = sha256(test_token_restore.encode()).hexdigest()
        
        db.password_resets.update_one(
            {"_id": reset_record["_id"]},
            {"$set": {"tokenHash": token_hash_restore}}
        )
        
        # Reset password back to original
        resp = requests.post(f"{API_BASE}/auth/reset-password", json={
            "token": test_token_restore,
            "password": RETAILER_PASSWORD
        })
        
        if resp.status_code == 200 and resp.json().get('ok'):
            print(f"✅ PASS: Password restored to Demo@2026")
            
            # IMPORTANT: Clear tokensRevokedAt to allow subsequent tests to work
            # This is necessary because password reset sets tokensRevokedAt, and we want
            # to test the route refactor without interference from the revocation mechanism
            db.users.update_one(
                {"email": RETAILER_EMAIL.lower()},
                {"$unset": {"tokensRevokedAt": "", "tokensRevokedReason": ""}}
            )
            print(f"   Cleared tokensRevokedAt for subsequent tests")
            
            # Add a small delay to ensure timestamp differences
            time.sleep(1)
            
            # Verify login works with restored password
            verify_session = requests.Session()
            verify_resp = verify_session.post(f"{API_BASE}/auth/login", json={
                "email": RETAILER_EMAIL,
                "password": RETAILER_PASSWORD
            })
            
            if verify_resp.status_code == 200:
                print(f"   Verified: Login works with restored password")
            else:
                print(f"⚠️  WARNING: Login with restored password failed: {verify_resp.status_code}")
        else:
            print(f"❌ FAIL: Password restore failed: {resp.status_code}")
            return False
            
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    return True

# =============================================================================
# TASK B: ROUTE REFACTOR (BEHAVIOR-PRESERVING)
# =============================================================================

def test_route_refactor_auth():
    """
    Task B: Route Refactor - Auth Endpoints
    Test all extracted auth endpoints for behavior parity
    """
    print_section("TASK B: ROUTE REFACTOR - AUTH ENDPOINTS")
    
    # Create a fresh session for this test group
    auth_session = requests.Session()
    
    # Test 13: POST /api/auth/login
    print_test(13, "POST /api/auth/login (retailer)")
    try:
        resp = auth_session.post(f"{API_BASE}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok') and data.get('user'):
            print(f"✅ PASS: Login successful")
            print(f"   User: {data['user'].get('email')}, Role: {data['user'].get('role')}")
            print(f"   Cookies: procur_at={bool(auth_session.cookies.get('procur_at'))}, procur_rt={bool(auth_session.cookies.get('procur_rt'))}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true and user object, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 14: POST /api/auth/register
    print_test(14, "POST /api/auth/register (validation tests)")
    try:
        # Test 14a: Missing fields
        resp = requests.post(f"{API_BASE}/auth/register", json={
            "email": "test@example.com"
            # Missing password, name, role
        })
        print(f"Status (missing fields): {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400:
            print(f"✅ PASS: Missing fields correctly rejected with 400")
        else:
            print(f"❌ FAIL: Expected 400 for missing fields, got {resp.status_code}")
            return False
        
        # Test 14b: Weak password
        resp = requests.post(f"{API_BASE}/auth/register", json={
            "email": f"test-{int(time.time())}@example.com",
            "password": "weak",
            "name": "Test User",
            "role": "retailer"
        })
        print(f"Status (weak password): {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400:
            print(f"✅ PASS: Weak password correctly rejected with 400")
        else:
            print(f"❌ FAIL: Expected 400 for weak password, got {resp.status_code}")
            return False
        
        # Test 14c: Duplicate email
        resp = requests.post(f"{API_BASE}/auth/register", json={
            "email": RETAILER_EMAIL,  # Existing email
            "password": "StrongPass@123",
            "name": "Test User",
            "role": "retailer"
        })
        print(f"Status (duplicate email): {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400:
            print(f"✅ PASS: Duplicate email correctly rejected with 400")
        else:
            print(f"❌ FAIL: Expected 400 for duplicate email, got {resp.status_code}")
            return False
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 15: GET /api/auth/me (authenticated)
    print_test(15, "GET /api/auth/me (authenticated)")
    try:
        resp = auth_session.get(f"{API_BASE}/auth/me")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('authenticated') and data.get('user'):
            print(f"✅ PASS: Authenticated user info returned")
            print(f"   User: {data['user'].get('email')}")
        else:
            print(f"❌ FAIL: Expected 200 with authenticated:true, got {resp.status_code}: {data}")
            print(f"   Cookies in session: procur_at={bool(auth_session.cookies.get('procur_at'))}, procur_rt={bool(auth_session.cookies.get('procur_rt'))}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 16: GET /api/auth/me (unauthenticated)
    print_test(16, "GET /api/auth/me (unauthenticated)")
    try:
        anon_session = requests.Session()
        resp = anon_session.get(f"{API_BASE}/auth/me")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 401 and not data.get('authenticated'):
            print(f"✅ PASS: Unauthenticated request correctly rejected")
        else:
            print(f"❌ FAIL: Expected 401 with authenticated:false, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 17: POST /api/auth/logout
    print_test(17, "POST /api/auth/logout")
    try:
        resp = auth_session.post(f"{API_BASE}/auth/logout")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok') and data.get('revoked') == 2:
            print(f"✅ PASS: Logout successful, revoked 2 tokens")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true and revoked:2, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 18: POST /api/auth/forgot-password (rate limit test)
    print_test(18, "POST /api/auth/forgot-password (rate limit test)")
    try:
        test_email = f"ratelimit-test-{int(time.time())}@example.com"
        
        # Send 5 requests (should succeed)
        for i in range(5):
            resp = requests.post(f"{API_BASE}/auth/forgot-password", json={
                "email": test_email
            })
            if resp.status_code != 200:
                print(f"❌ FAIL: Request {i+1} failed with {resp.status_code}")
                return False
        
        print(f"   Sent 5 requests successfully")
        
        # 6th request should be rate limited
        resp = requests.post(f"{API_BASE}/auth/forgot-password", json={
            "email": test_email
        })
        print(f"Status (6th request): {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 429 and data.get('code') == 'RATE_LIMITED':
            print(f"✅ PASS: Rate limit enforced at 6th request")
        else:
            print(f"❌ FAIL: Expected 429 RATE_LIMITED, got {resp.status_code}: {data}")
            return False
        
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 19: GET /api/auth/reset-password/verify
    print_test(19, "GET /api/auth/reset-password/verify (invalid token)")
    try:
        resp = requests.get(f"{API_BASE}/auth/reset-password/verify?token=invalid")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and not data.get('ok') and data.get('code') == 'INVALID_TOKEN':
            print(f"✅ PASS: Invalid token correctly rejected")
        else:
            print(f"❌ FAIL: Expected 400 with ok:false and code:INVALID_TOKEN, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    return True

def test_route_refactor_admin():
    """
    Task B: Route Refactor - Admin Endpoints
    Test all extracted admin endpoints for behavior parity
    """
    print_section("TASK B: ROUTE REFACTOR - ADMIN ENDPOINTS")
    
    # Test 20: POST /api/admin/auth/login (admin)
    print_test(20, "POST /api/admin/auth/login (admin credentials)")
    try:
        admin_session = requests.Session()
        resp = admin_session.post(f"{API_BASE}/admin/auth/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok') and data.get('user', {}).get('role') == 'admin':
            print(f"✅ PASS: Admin login successful")
            print(f"   User: {data['user'].get('username')}, Role: {data['user'].get('role')}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true and role:admin, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 21: POST /api/admin/auth/login (retailer credentials - should fail)
    print_test(21, "POST /api/admin/auth/login (retailer credentials - MUST fail)")
    try:
        resp = requests.post(f"{API_BASE}/admin/auth/login", json={
            "username": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 401:
            print(f"✅ PASS: Retailer credentials correctly rejected")
        else:
            print(f"❌ FAIL: Expected 401, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 22: GET /api/admin/creators (admin only)
    print_test(22, "GET /api/admin/creators (admin session)")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators?status=all&limit=10")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            print(f"✅ PASS: Admin can list creators")
            print(f"   Total: {data.get('total', 0)}, Counts: {data.get('counts', {})}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 23: GET /api/admin/creators (retailer session - should fail)
    print_test(23, "GET /api/admin/creators (retailer session - MUST return 403)")
    try:
        retailer_session = requests.Session()
        retailer_session.post(f"{API_BASE}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        
        resp = retailer_session.get(f"{API_BASE}/admin/creators")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 403:
            print(f"✅ PASS: Retailer correctly rejected with 403")
        else:
            print(f"❌ FAIL: Expected 403, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 24: GET /api/admin/creators/{id} (valid ID)
    print_test(24, "GET /api/admin/creators/{id} (admin session)")
    try:
        # First get a list of creators to get a valid ID
        resp = admin_session.get(f"{API_BASE}/admin/creators?status=all&limit=1")
        data = resp.json()
        
        if data.get('creators') and len(data['creators']) > 0:
            creator_id = data['creators'][0].get('id')
            
            # Now get the specific creator
            resp = admin_session.get(f"{API_BASE}/admin/creators/{creator_id}")
            print(f"Status: {resp.status_code}")
            data = resp.json()
            
            if resp.status_code == 200 and data.get('ok') and data.get('creator'):
                print(f"✅ PASS: Admin can get creator by ID")
                print(f"   Creator: {data['creator'].get('fullName')}, Status: {data['creator'].get('status')}")
            else:
                print(f"❌ FAIL: Expected 200 with ok:true and creator object, got {resp.status_code}: {data}")
                return False
        else:
            print(f"⚠️  SKIP: No creators found in database")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 25: GET /api/admin/creators/{id} (invalid ID)
    print_test(25, "GET /api/admin/creators/{id} (invalid ID - MUST return 404)")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators/invalid-id-12345")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 404:
            print(f"✅ PASS: Invalid ID correctly rejected with 404")
        else:
            print(f"❌ FAIL: Expected 404, got {resp.status_code}: {data}")
            return False
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 26: POST /api/admin/creators/{id}/status (admin only)
    print_test(26, "POST /api/admin/creators/{id}/status (admin session)")
    try:
        # Get a creator ID first
        resp = admin_session.get(f"{API_BASE}/admin/creators?status=all&limit=1")
        data = resp.json()
        
        if data.get('creators') and len(data['creators']) > 0:
            creator_id = data['creators'][0].get('id')
            current_status = data['creators'][0].get('status')
            
            # Try to update status (use same status to avoid side effects)
            resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
                "status": current_status,
                "note": "Regression test - no change"
            })
            print(f"Status: {resp.status_code}")
            data = resp.json()
            
            if resp.status_code == 200 and data.get('ok'):
                print(f"✅ PASS: Admin can update creator status")
                print(f"   Creator: {data.get('creator', {}).get('fullName')}, Status: {data.get('creator', {}).get('status')}")
            else:
                print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
                return False
        else:
            print(f"⚠️  SKIP: No creators found in database")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    # Test 27: POST /api/admin/creators/{id}/status (invalid status)
    print_test(27, "POST /api/admin/creators/{id}/status (invalid status - MUST return 400)")
    try:
        # Get a creator ID first
        resp = admin_session.get(f"{API_BASE}/admin/creators?status=all&limit=1")
        data = resp.json()
        
        if data.get('creators') and len(data['creators']) > 0:
            creator_id = data['creators'][0].get('id')
            
            # Try to update with invalid status
            resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
                "status": "invalid_status_xyz"
            })
            print(f"Status: {resp.status_code}")
            data = resp.json()
            
            if resp.status_code == 400:
                print(f"✅ PASS: Invalid status correctly rejected with 400")
            else:
                print(f"❌ FAIL: Expected 400, got {resp.status_code}: {data}")
                return False
        else:
            print(f"⚠️  SKIP: No creators found in database")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
        return False
    
    return True

# =============================================================================
# MAIN TEST RUNNER
# =============================================================================

def main():
    print("\n" + "="*80)
    print("JWT REVOCATION + ROUTE REFACTOR REGRESSION TESTS (2026-06)")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print(f"MongoDB: {MONGO_URL}/{DB_NAME}")
    
    results = {
        "Task A.1: JWT Revocation - Logout": False,
        "Task A.2: JWT Revocation - Password Reset": False,
        "Task B.1: Route Refactor - Auth Endpoints": False,
        "Task B.2: Route Refactor - Admin Endpoints": False
    }
    
    # Run all test groups
    try:
        results["Task A.1: JWT Revocation - Logout"] = test_jwt_revocation_logout()
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR in Task A.1: {e}")
    
    try:
        results["Task A.2: JWT Revocation - Password Reset"] = test_jwt_revocation_password_reset()
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR in Task A.2: {e}")
    
    try:
        results["Task B.1: Route Refactor - Auth Endpoints"] = test_route_refactor_auth()
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR in Task B.1: {e}")
    
    try:
        results["Task B.2: Route Refactor - Admin Endpoints"] = test_route_refactor_admin()
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR in Task B.2: {e}")
    
    # Print summary
    print_section("TEST SUMMARY")
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for task, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {task}")
    
    print(f"\nTotal: {passed}/{total} test groups passed ({passed*100//total}%)")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        return 0
    else:
        print(f"\n⚠️  {total - passed} test group(s) failed")
        return 1

if __name__ == "__main__":
    exit(main())
