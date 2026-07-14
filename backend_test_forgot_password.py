#!/usr/bin/env python3
"""
Backend test for Forgot Password flow (Sprint 3.8)
Tests POST /api/auth/forgot-password, GET /api/auth/reset-password/verify, POST /api/auth/reset-password
"""
import requests
import json
import time
import hashlib
from pymongo import MongoClient

# Configuration
BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"
MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "your_database_name"

# Test credentials
DEMO_EMAIL = "demo@procur.in"
DEMO_PASSWORD = "Demo@2026"
SELLER_EMAIL = "seller@procur.in"
SELLER_PASSWORD = "Seller@2026"

# MongoDB client
mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]

def print_test(msg):
    print(f"\n{'='*80}")
    print(f"TEST: {msg}")
    print('='*80)

def print_result(success, msg):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {msg}")

def sha256hex(token):
    """Compute SHA-256 hash of token"""
    return hashlib.sha256(token.encode()).hexdigest()

def get_raw_token_from_db(email):
    """
    Since forgot-password doesn't return the raw token (enumeration-safety),
    we need to read it from MongoDB and swap the tokenHash with a known hash.
    Returns a raw token that we can use for testing.
    """
    # Generate a known token
    import secrets
    raw_token = secrets.token_hex(32)  # 64 hex chars
    token_hash = sha256hex(raw_token)
    
    # Find the most recent password_resets record for this email
    record = db.password_resets.find_one(
        {"email": email.lower()},
        sort=[("createdAt", -1)]
    )
    
    if not record:
        return None
    
    # Replace the tokenHash with our known hash
    db.password_resets.update_one(
        {"_id": record["_id"]},
        {"$set": {"tokenHash": token_hash}}
    )
    
    return raw_token

def cleanup_password_resets(email):
    """Clean up password reset tokens for an email"""
    db.password_resets.delete_many({"email": email.lower()})

def restore_user_password(email, password):
    """Restore user password using bcrypt hash"""
    import bcrypt
    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    db.users.update_one(
        {"email": email.lower()},
        {"$set": {"password_hash": password_hash}}
    )

# Test counters
total_tests = 0
passed_tests = 0

try:
    # ========================================================================
    # SCENARIO 1: Enumeration-safety (fake email returns same 200 message)
    # ========================================================================
    print_test("SCENARIO 1: Enumeration-safety - fake email returns same 200 message")
    total_tests += 1
    
    resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": "nonexistent@fake.com"})
    if resp.status_code == 200 and resp.json().get("ok") == True:
        msg = resp.json().get("message", "")
        if "If an account exists" in msg or "sent a reset link" in msg:
            print_result(True, f"Fake email returns 200 with generic message: {msg[:80]}")
            passed_tests += 1
        else:
            print_result(False, f"Unexpected message: {msg}")
    else:
        print_result(False, f"Expected 200, got {resp.status_code}: {resp.text[:200]}")

    # ========================================================================
    # SCENARIO 2: Real email returns same 200 message (enumeration-safe)
    # ========================================================================
    print_test("SCENARIO 2: Real email returns same 200 message")
    total_tests += 1
    
    # Clean up any existing tokens first
    cleanup_password_resets(DEMO_EMAIL)
    
    resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": DEMO_EMAIL})
    if resp.status_code == 200 and resp.json().get("ok") == True:
        msg = resp.json().get("message", "")
        if "If an account exists" in msg or "sent a reset link" in msg:
            print_result(True, f"Real email returns 200 with same generic message: {msg[:80]}")
            passed_tests += 1
            
            # Verify token was created in DB
            record = db.password_resets.find_one({"email": DEMO_EMAIL.lower()})
            if record and record.get("tokenHash"):
                print(f"   ✓ Token created in DB with hash: {record['tokenHash'][:16]}...")
            else:
                print(f"   ⚠ Warning: No token found in DB")
        else:
            print_result(False, f"Unexpected message: {msg}")
    else:
        print_result(False, f"Expected 200, got {resp.status_code}: {resp.text[:200]}")

    # ========================================================================
    # SCENARIO 3: Rate limit on forgot-password (6th call returns 429)
    # ========================================================================
    print_test("SCENARIO 3: Rate limit - 6th call within hour returns 429")
    total_tests += 1
    
    # Clean up first
    cleanup_password_resets("ratelimit@test.com")
    
    # Make 6 consecutive requests
    rate_limit_hit = False
    for i in range(1, 7):
        resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": "ratelimit@test.com"})
        if i <= 5:
            if resp.status_code != 200:
                print(f"   ⚠ Request {i}/6: Expected 200, got {resp.status_code}")
        else:
            # 6th request should be rate limited
            if resp.status_code == 429:
                rate_limit_hit = True
                print(f"   ✓ Request {i}/6: Rate limited (429)")
            else:
                print(f"   ✗ Request {i}/6: Expected 429, got {resp.status_code}")
    
    if rate_limit_hit:
        print_result(True, "Rate limit enforced on 6th request")
        passed_tests += 1
    else:
        print_result(False, "Rate limit not enforced")

    # Wait a bit to avoid rate limit issues for next tests
    time.sleep(2)

    # ========================================================================
    # SCENARIO 4: GET /api/auth/reset-password/verify - valid token
    # ========================================================================
    print_test("SCENARIO 4: Verify endpoint - valid token returns ok:true with email")
    total_tests += 1
    
    # Create a fresh token for demo user
    cleanup_password_resets(DEMO_EMAIL)
    resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": DEMO_EMAIL})
    time.sleep(0.5)
    
    # Get a usable token from DB
    raw_token = get_raw_token_from_db(DEMO_EMAIL)
    if raw_token:
        resp = requests.get(f"{BASE_URL}/auth/reset-password/verify?token={raw_token}")
        if resp.status_code == 200 and resp.json().get("ok") == True:
            email = resp.json().get("email")
            if email == DEMO_EMAIL.lower():
                print_result(True, f"Valid token verified, email: {email}")
                passed_tests += 1
            else:
                print_result(False, f"Email mismatch: expected {DEMO_EMAIL.lower()}, got {email}")
        else:
            print_result(False, f"Expected 200 ok:true, got {resp.status_code}: {resp.json()}")
    else:
        print_result(False, "Could not get raw token from DB")

    # ========================================================================
    # SCENARIO 5: Verify endpoint - invalid token format
    # ========================================================================
    print_test("SCENARIO 5: Verify endpoint - malformed token returns INVALID_TOKEN")
    total_tests += 1
    
    resp = requests.get(f"{BASE_URL}/auth/reset-password/verify?token=short")
    if resp.status_code == 400 and resp.json().get("code") == "INVALID_TOKEN":
        print_result(True, "Malformed token correctly rejected")
        passed_tests += 1
    else:
        print_result(False, f"Expected 400 INVALID_TOKEN, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # SCENARIO 6: Verify endpoint - nonexistent token
    # ========================================================================
    print_test("SCENARIO 6: Verify endpoint - nonexistent token returns INVALID_TOKEN")
    total_tests += 1
    
    fake_token = "a" * 64  # Valid format but doesn't exist
    resp = requests.get(f"{BASE_URL}/auth/reset-password/verify?token={fake_token}")
    if resp.status_code == 400 and resp.json().get("code") == "INVALID_TOKEN":
        print_result(True, "Nonexistent token correctly rejected")
        passed_tests += 1
    else:
        print_result(False, f"Expected 400 INVALID_TOKEN, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # SCENARIO 7: Happy path - consume token with valid password
    # ========================================================================
    print_test("SCENARIO 7: Happy path - consume token with valid password")
    total_tests += 1
    
    # Create a fresh token
    cleanup_password_resets(DEMO_EMAIL)
    resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": DEMO_EMAIL})
    time.sleep(0.5)
    
    raw_token = get_raw_token_from_db(DEMO_EMAIL)
    if raw_token:
        new_password = "NewDemo@2026"
        resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
            "token": raw_token,
            "password": new_password
        })
        
        if resp.status_code == 200 and resp.json().get("ok") == True:
            print_result(True, f"Password reset successful: {resp.json().get('message', '')[:80]}")
            passed_tests += 1
            
            # Verify token is marked as used
            record = db.password_resets.find_one({"tokenHash": sha256hex(raw_token)})
            if record and record.get("usedAt"):
                print(f"   ✓ Token marked as used at {record['usedAt']}")
            else:
                print(f"   ⚠ Warning: Token not marked as used")
        else:
            print_result(False, f"Expected 200 ok:true, got {resp.status_code}: {resp.json()}")
    else:
        print_result(False, "Could not get raw token from DB")

    # ========================================================================
    # SCENARIO 8: Old password rejected after reset
    # ========================================================================
    print_test("SCENARIO 8: Old password rejected after reset")
    total_tests += 1
    
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": DEMO_EMAIL,
        "password": DEMO_PASSWORD  # Old password
    })
    
    if resp.status_code == 401:
        print_result(True, "Old password correctly rejected")
        passed_tests += 1
    else:
        print_result(False, f"Expected 401, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # SCENARIO 9: New password works for login
    # ========================================================================
    print_test("SCENARIO 9: New password works for login")
    total_tests += 1
    
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": DEMO_EMAIL,
        "password": "NewDemo@2026"  # New password
    })
    
    if resp.status_code == 200 and resp.json().get("ok") == True:
        user = resp.json().get("user", {})
        print_result(True, f"Login successful with new password, user: {user.get('email')}")
        passed_tests += 1
    else:
        print_result(False, f"Expected 200 ok:true, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # SCENARIO 10: Same token cannot be reused (USED)
    # ========================================================================
    print_test("SCENARIO 10: Same token cannot be reused")
    total_tests += 1
    
    # Try to use the same token again
    resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
        "token": raw_token,
        "password": "AnotherPassword@2026"
    })
    
    if resp.status_code == 400 and resp.json().get("code") == "USED":
        print_result(True, f"Used token correctly rejected: {resp.json().get('error', '')[:80]}")
        passed_tests += 1
    else:
        print_result(False, f"Expected 400 USED, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # SCENARIO 11: Weak password rejected (<8 chars)
    # ========================================================================
    print_test("SCENARIO 11: Weak password rejected (<8 chars)")
    total_tests += 1
    
    # Create a fresh token
    cleanup_password_resets(DEMO_EMAIL)
    resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": DEMO_EMAIL})
    time.sleep(0.5)
    
    raw_token = get_raw_token_from_db(DEMO_EMAIL)
    if raw_token:
        resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
            "token": raw_token,
            "password": "Short1"  # Only 6 chars
        })
        
        if resp.status_code == 400 and resp.json().get("code") == "WEAK_PASSWORD":
            print_result(True, f"Weak password rejected: {resp.json().get('error', '')}")
            passed_tests += 1
        else:
            print_result(False, f"Expected 400 WEAK_PASSWORD, got {resp.status_code}: {resp.json()}")
    else:
        print_result(False, "Could not get raw token from DB")

    # ========================================================================
    # SCENARIO 12: Malformed token rejected
    # ========================================================================
    print_test("SCENARIO 12: Malformed token rejected")
    total_tests += 1
    
    resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
        "token": "short",  # Not 64 hex chars
        "password": "ValidPassword@2026"
    })
    
    if resp.status_code == 400 and resp.json().get("code") == "INVALID_TOKEN":
        print_result(True, "Malformed token rejected")
        passed_tests += 1
    else:
        print_result(False, f"Expected 400 INVALID_TOKEN, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # SCENARIO 13: Manually expired token rejected
    # ========================================================================
    print_test("SCENARIO 13: Manually expired token returns EXPIRED")
    total_tests += 1
    
    # Wait to avoid rate limit
    time.sleep(3)
    
    # Create a fresh token using a different email to avoid rate limit
    test_email = "expired-test@procur.in"
    cleanup_password_resets(test_email)
    
    # First create a user record if it doesn't exist (copy from demo user)
    demo_user = db.users.find_one({"email": DEMO_EMAIL.lower()})
    if demo_user:
        test_user = db.users.find_one({"email": test_email.lower()})
        if not test_user:
            import secrets
            db.users.insert_one({
                "id": secrets.token_hex(16),
                "email": test_email.lower(),
                "password_hash": demo_user["password_hash"],
                "name": "Expired Test User",
                "role": "retailer",
                "createdAt": demo_user.get("createdAt"),
                "updatedAt": demo_user.get("updatedAt")
            })
    
    resp = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": test_email})
    time.sleep(0.5)
    
    raw_token = get_raw_token_from_db(test_email)
    if raw_token:
        # Manually expire the token in DB
        from datetime import datetime, timedelta
        past_date = datetime.utcnow() - timedelta(hours=2)
        db.password_resets.update_one(
            {"tokenHash": sha256hex(raw_token)},
            {"$set": {"expiresAt": past_date}}
        )
        
        resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
            "token": raw_token,
            "password": "ValidPassword@2026"
        })
        
        if resp.status_code == 400 and resp.json().get("code") == "EXPIRED":
            print_result(True, f"Expired token rejected: {resp.json().get('error', '')[:80]}")
            passed_tests += 1
        else:
            print_result(False, f"Expected 400 EXPIRED, got {resp.status_code}: {resp.json()}")
        
        # Cleanup test user
        db.users.delete_one({"email": test_email.lower()})
        cleanup_password_resets(test_email)
    else:
        print_result(False, "Could not get raw token from DB")

    # ========================================================================
    # SCENARIO 14: Sibling token invalidation
    # ========================================================================
    print_test("SCENARIO 14: Sibling token invalidation")
    total_tests += 1
    
    # Wait to avoid rate limit
    time.sleep(5)
    
    # Use a different test email to avoid rate limit issues
    sibling_email = "sibling-test@procur.in"
    cleanup_password_resets(sibling_email)
    
    # Create test user if doesn't exist
    demo_user = db.users.find_one({"email": DEMO_EMAIL.lower()})
    if demo_user:
        test_user = db.users.find_one({"email": sibling_email.lower()})
        if not test_user:
            import secrets
            db.users.insert_one({
                "id": secrets.token_hex(16),
                "email": sibling_email.lower(),
                "password_hash": demo_user["password_hash"],
                "name": "Sibling Test User",
                "role": "retailer",
                "createdAt": demo_user.get("createdAt"),
                "updatedAt": demo_user.get("updatedAt")
            })
    
    # First token
    resp1 = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": sibling_email})
    time.sleep(0.5)
    token1 = get_raw_token_from_db(sibling_email)
    
    # Second token (will create a new record)
    time.sleep(2)
    resp2 = requests.post(f"{BASE_URL}/auth/forgot-password", json={"email": sibling_email})
    time.sleep(0.5)
    
    # Get the second token (most recent)
    records = list(db.password_resets.find({"email": sibling_email.lower()}).sort("createdAt", -1).limit(2))
    if len(records) >= 2 and token1:
        # Generate a new token for the second record
        import secrets
        token2 = secrets.token_hex(32)
        token2_hash = sha256hex(token2)
        db.password_resets.update_one(
            {"_id": records[0]["_id"]},
            {"$set": {"tokenHash": token2_hash}}
        )
        
        # Consume the first token
        resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
            "token": token1,
            "password": "SiblingTest@2026"
        })
        
        if resp.status_code == 200:
            print(f"   ✓ First token consumed successfully")
            
            # Try to use the second token (should be invalidated)
            time.sleep(0.5)
            resp = requests.post(f"{BASE_URL}/auth/reset-password", json={
                "token": token2,
                "password": "AnotherPassword@2026"
            })
            
            if resp.status_code == 400 and resp.json().get("code") == "USED":
                print_result(True, f"Sibling token invalidated: {resp.json().get('error', '')[:80]}")
                passed_tests += 1
                
                # Verify in DB
                record = db.password_resets.find_one({"tokenHash": token2_hash})
                if record and record.get("invalidatedBy") == "sibling_reset":
                    print(f"   ✓ DB record shows invalidatedBy: sibling_reset")
            else:
                print_result(False, f"Expected 400 USED, got {resp.status_code}: {resp.json()}")
        else:
            print_result(False, f"First token consumption failed: {resp.status_code}: {resp.json()}")
        
        # Cleanup test user
        db.users.delete_one({"email": sibling_email.lower()})
        cleanup_password_resets(sibling_email)
    else:
        print_result(False, f"Could not create two tokens for sibling test (records: {len(records)}, token1: {bool(token1)})")

    # ========================================================================
    # SCENARIO 15: Regression - normal login still works for untouched users
    # ========================================================================
    print_test("SCENARIO 15: Regression - normal login works for untouched users")
    total_tests += 1
    
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": SELLER_EMAIL,
        "password": SELLER_PASSWORD
    })
    
    if resp.status_code == 200 and resp.json().get("ok") == True:
        user = resp.json().get("user", {})
        print_result(True, f"Untouched user login works, email: {user.get('email')}")
        passed_tests += 1
    else:
        print_result(False, f"Expected 200 ok:true, got {resp.status_code}: {resp.json()}")

    # ========================================================================
    # CLEANUP: Restore demo@procur.in password to Demo@2026
    # ========================================================================
    print_test("CLEANUP: Restore demo@procur.in password to Demo@2026")
    
    restore_user_password(DEMO_EMAIL, DEMO_PASSWORD)
    
    # Verify restoration
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": DEMO_EMAIL,
        "password": DEMO_PASSWORD
    })
    
    if resp.status_code == 200 and resp.json().get("ok") == True:
        print_result(True, "Password restored successfully")
    else:
        print_result(False, f"Password restoration failed: {resp.status_code}")
    
    # Clean up password reset tokens
    cleanup_password_resets(DEMO_EMAIL)
    cleanup_password_resets("ratelimit@test.com")

except Exception as e:
    print(f"\n❌ FATAL ERROR: {str(e)}")
    import traceback
    traceback.print_exc()

finally:
    # Close MongoDB connection
    mongo_client.close()
    
    # Print summary
    print("\n" + "="*80)
    print("FORGOT PASSWORD FLOW BACKEND TEST SUMMARY")
    print("="*80)
    print(f"Total tests: {total_tests}")
    print(f"Passed: {passed_tests}")
    print(f"Failed: {total_tests - passed_tests}")
    print(f"Success rate: {(passed_tests/total_tests*100):.1f}%")
    print("="*80)
    
    if passed_tests == total_tests:
        print("\n✅ ALL TESTS PASSED")
    else:
        print(f"\n⚠️  {total_tests - passed_tests} TEST(S) FAILED")
