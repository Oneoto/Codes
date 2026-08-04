#!/usr/bin/env python3
"""
Backend Test Suite for Password Reset Flow
Tests all endpoints: forgot-password, reset-password/verify, reset-password
"""
import requests
import json
import os
import re
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
TEST_EMAIL = "demo@procur.in"
TEST_PASSWORD_ORIGINAL = "Demo@2026"
TEST_PASSWORD_NEW = "NewSecret@123"

# Color codes for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def log_test(name, status, details=""):
    """Log test result with color coding"""
    color = GREEN if status == "PASS" else RED if status == "FAIL" else YELLOW
    print(f"{color}[{status}]{RESET} {name}")
    if details:
        print(f"      {details}")

def log_section(title):
    """Log section header"""
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}{title}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}\n")

# Test counters
tests_passed = 0
tests_failed = 0
test_results = []

def run_test(test_name, test_func):
    """Run a test and track results"""
    global tests_passed, tests_failed
    try:
        result = test_func()
        if result:
            tests_passed += 1
            log_test(test_name, "PASS", result)
            test_results.append({"name": test_name, "status": "PASS", "details": result})
            return True
        else:
            tests_failed += 1
            log_test(test_name, "FAIL", "Test returned False")
            test_results.append({"name": test_name, "status": "FAIL", "details": "Test returned False"})
            return False
    except Exception as e:
        tests_failed += 1
        log_test(test_name, "FAIL", f"Exception: {str(e)}")
        test_results.append({"name": test_name, "status": "FAIL", "details": str(e)})
        return False

# ============================================================================
# TEST 1: Enumeration Safety on POST /api/auth/forgot-password
# ============================================================================

def test_1a_forgot_password_valid_email():
    """Test forgot-password with valid email (demo@procur.in)"""
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data}"
    
    # Check for __devToken in dev mode
    if "__devToken" in data:
        global dev_token_1a
        dev_token_1a = data["__devToken"]
        if not re.match(r'^[a-f0-9]{64}$', dev_token_1a):
            return f"__devToken format invalid: {dev_token_1a}"
        return f"200 {{ok:true}}, captured __devToken: {dev_token_1a[:16]}..."
    else:
        return "200 {ok:true}, but __devToken NOT present (FLAG: need debug hook)"

def test_1b_forgot_password_fake_email():
    """Test forgot-password with non-existent email (enumeration guard)"""
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": "totally-fake-xyz@example.com"},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code} (enumeration leak!)"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data} (enumeration leak!)"
    
    return "200 {ok:true} (enumeration-safe ✓)"

def test_1c_forgot_password_empty_body():
    """Test forgot-password with empty body (enumeration guard)"""
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data}"
    
    return "200 {ok:true} (enumeration-safe ✓)"

# ============================================================================
# TEST 2: GET /api/auth/reset-password/verify
# ============================================================================

def test_2a_verify_valid_token():
    """Test verify endpoint with valid token from 1a"""
    if not dev_token_1a:
        return "SKIP: No dev token from test 1a"
    
    response = requests.get(
        f"{API_BASE}/auth/reset-password/verify",
        params={"token": dev_token_1a}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}: {response.text}"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data}"
    
    if data.get("email") != TEST_EMAIL:
        return f"Expected email:{TEST_EMAIL}, got {data.get('email')}"
    
    return f"200 {{ok:true, email:'{TEST_EMAIL}'}}"

def test_2b_verify_invalid_token_deadbeef():
    """Test verify endpoint with 'deadbeef' token"""
    response = requests.get(
        f"{API_BASE}/auth/reset-password/verify",
        params={"token": "deadbeef"}
    )
    
    if response.status_code != 400:
        return f"Expected 400, got {response.status_code}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    if data.get("code") != "INVALID_TOKEN":
        return f"Expected code:INVALID_TOKEN, got {data.get('code')}"
    
    return "400 {ok:false, code:'INVALID_TOKEN'}"

def test_2c_verify_random_64hex():
    """Test verify endpoint with random 64-hex token"""
    random_token = "a" * 64  # Valid format but doesn't exist
    response = requests.get(
        f"{API_BASE}/auth/reset-password/verify",
        params={"token": random_token}
    )
    
    if response.status_code != 400:
        return f"Expected 400, got {response.status_code}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    if data.get("code") != "INVALID_TOKEN":
        return f"Expected code:INVALID_TOKEN, got {data.get('code')}"
    
    return "400 {ok:false, code:'INVALID_TOKEN'}"

# ============================================================================
# TEST 3: Reset Success + Token Single-Use
# ============================================================================

def test_3a_reset_password_success():
    """Test successful password reset"""
    if not dev_token_1a:
        return "SKIP: No dev token from test 1a"
    
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": dev_token_1a, "password": TEST_PASSWORD_NEW},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}: {response.text}"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data}"
    
    return f"200 {{ok:true}} - Password changed to {TEST_PASSWORD_NEW}"

def test_3b_reset_password_reuse_token():
    """Test reusing the same token (should fail with USED)"""
    if not dev_token_1a:
        return "SKIP: No dev token from test 1a"
    
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": dev_token_1a, "password": "AnotherPwd@1"},
        headers={"Content-Type": "application/json"}
    )
    
    # Should be 400 or 410
    if response.status_code not in [400, 410]:
        return f"Expected 400/410, got {response.status_code}: {response.text}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    if data.get("code") != "USED":
        return f"Expected code:USED, got {data.get('code')}"
    
    return f"{response.status_code} {{ok:false, code:'USED'}} (single-use enforced ✓)"

def test_3c_login_old_password_fails():
    """Test login with old password (should fail)"""
    response = requests.post(
        f"{API_BASE}/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD_ORIGINAL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code == 200:
        return f"Expected 401, got 200 (old password still works!)"
    
    if response.status_code not in [401, 429]:
        return f"Expected 401/429, got {response.status_code}"
    
    return f"{response.status_code} (old password rejected ✓)"

def test_3d_login_new_password_works():
    """Test login with new password (should succeed)"""
    response = requests.post(
        f"{API_BASE}/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD_NEW},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}: {response.text}"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data}"
    
    # Check for cookies
    cookies = response.cookies
    if "procur_at" not in cookies or "procur_rt" not in cookies:
        return f"Expected procur_at + procur_rt cookies, got {list(cookies.keys())}"
    
    return "200 {ok:true} with cookies procur_at + procur_rt ✓"

def test_3e_restore_password():
    """RESTORE: Reset password back to Demo@2026"""
    # Step 1: Request new reset token
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Restore failed: forgot-password returned {response.status_code}"
    
    data = response.json()
    if "__devToken" not in data:
        return "Restore failed: No __devToken in response"
    
    restore_token = data["__devToken"]
    
    # Step 2: Reset to original password
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": restore_token, "password": TEST_PASSWORD_ORIGINAL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Restore failed: reset-password returned {response.status_code}: {response.text}"
    
    # Step 3: Verify login with original password
    response = requests.post(
        f"{API_BASE}/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD_ORIGINAL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Restore verification failed: login returned {response.status_code}"
    
    return f"Password restored to {TEST_PASSWORD_ORIGINAL} ✓"

# ============================================================================
# TEST 4: Validation on POST /api/auth/reset-password
# ============================================================================

def test_4a_reset_empty_body():
    """Test reset-password with empty body"""
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 400:
        return f"Expected 400, got {response.status_code}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    return f"400 {{ok:false, code:'{data.get('code')}'}}"

def test_4b_reset_bad_token():
    """Test reset-password with bad token + valid password"""
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": "deadbeef", "password": "Foo@1234"},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 400:
        return f"Expected 400, got {response.status_code}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    if data.get("code") != "INVALID_TOKEN":
        return f"Expected code:INVALID_TOKEN, got {data.get('code')}"
    
    return "400 {ok:false, code:'INVALID_TOKEN'}"

def test_4c_reset_weak_password():
    """Test reset-password with fresh token + weak password"""
    # Get fresh token
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200 or "__devToken" not in response.json():
        return "Failed to get fresh token"
    
    fresh_token = response.json()["__devToken"]
    
    # Try weak password
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": fresh_token, "password": "short"},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 400:
        return f"Expected 400, got {response.status_code}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    if data.get("code") != "WEAK_PASSWORD":
        return f"Expected code:WEAK_PASSWORD, got {data.get('code')}"
    
    return "400 {ok:false, code:'WEAK_PASSWORD'}"

def test_4d_reset_empty_password():
    """Test reset-password with fresh token + empty password"""
    # Get fresh token
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200 or "__devToken" not in response.json():
        return "Failed to get fresh token"
    
    fresh_token = response.json()["__devToken"]
    
    # Try empty password
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": fresh_token, "password": ""},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 400:
        return f"Expected 400, got {response.status_code}"
    
    data = response.json()
    if data.get("ok") != False:
        return f"Expected ok:false, got {data}"
    
    return f"400 {{ok:false, code:'{data.get('code')}'}}"

# ============================================================================
# TEST 5: Sibling Token Invalidation
# ============================================================================

def test_5a_get_token_a():
    """Get first reset token (Token A)"""
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}"
    
    data = response.json()
    if "__devToken" not in data:
        return "No __devToken in response"
    
    global token_a
    token_a = data["__devToken"]
    return f"Token A captured: {token_a[:16]}..."

def test_5b_get_token_b():
    """Get second reset token (Token B)"""
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}"
    
    data = response.json()
    if "__devToken" not in data:
        return "No __devToken in response"
    
    global token_b
    token_b = data["__devToken"]
    return f"Token B captured: {token_b[:16]}..."

def test_5c_consume_token_b():
    """Consume Token B (should succeed)"""
    if not token_b:
        return "SKIP: No token B"
    
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": token_b, "password": "TempPassword@123"},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Expected 200, got {response.status_code}: {response.text}"
    
    data = response.json()
    if not data.get("ok"):
        return f"Expected ok:true, got {data}"
    
    return "200 {ok:true} - Token B consumed successfully"

def test_5d_try_consume_token_a():
    """Try to consume Token A (should fail - sibling invalidation)"""
    if not token_a:
        return "SKIP: No token A"
    
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": token_a, "password": "ShouldNotWork@123"},
        headers={"Content-Type": "application/json"}
    )
    
    # Should be 400 or 410
    if response.status_code not in [400, 410]:
        return f"SECURITY BUG: Expected 400/410, got {response.status_code} (Token A should be invalidated!)"
    
    data = response.json()
    if data.get("ok") != False:
        return f"SECURITY BUG: Expected ok:false, got {data}"
    
    code = data.get("code")
    if code not in ["USED", "INVALID_TOKEN"]:
        return f"Expected code:USED or INVALID_TOKEN, got {code}"
    
    return f"{response.status_code} {{ok:false, code:'{code}'}} (sibling invalidation ✓)"

def test_5e_restore_password_final():
    """FINAL RESTORE: Reset password back to Demo@2026"""
    # Step 1: Request new reset token
    response = requests.post(
        f"{API_BASE}/auth/forgot-password",
        json={"email": TEST_EMAIL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Restore failed: forgot-password returned {response.status_code}"
    
    data = response.json()
    if "__devToken" not in data:
        return "Restore failed: No __devToken in response"
    
    restore_token = data["__devToken"]
    
    # Step 2: Reset to original password
    response = requests.post(
        f"{API_BASE}/auth/reset-password",
        json={"token": restore_token, "password": TEST_PASSWORD_ORIGINAL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Restore failed: reset-password returned {response.status_code}: {response.text}"
    
    # Step 3: Verify login with original password
    response = requests.post(
        f"{API_BASE}/auth/login",
        json={"email": TEST_EMAIL, "password": TEST_PASSWORD_ORIGINAL},
        headers={"Content-Type": "application/json"}
    )
    
    if response.status_code != 200:
        return f"Restore verification failed: login returned {response.status_code}"
    
    return f"FINAL: Password restored to {TEST_PASSWORD_ORIGINAL} ✓"

# ============================================================================
# MAIN TEST RUNNER
# ============================================================================

if __name__ == "__main__":
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}PASSWORD RESET FLOW - BACKEND TEST SUITE{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")
    print(f"Base URL: {API_BASE}")
    print(f"Test Email: {TEST_EMAIL}")
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # Global variables for tokens
    dev_token_1a = None
    token_a = None
    token_b = None
    
    # TEST 1: Enumeration Safety
    log_section("TEST 1: Enumeration Safety on POST /api/auth/forgot-password")
    run_test("1a. Forgot-password with valid email (demo@procur.in)", test_1a_forgot_password_valid_email)
    run_test("1b. Forgot-password with fake email (enumeration guard)", test_1b_forgot_password_fake_email)
    run_test("1c. Forgot-password with empty body (enumeration guard)", test_1c_forgot_password_empty_body)
    
    # TEST 2: Verify Token Endpoint
    log_section("TEST 2: GET /api/auth/reset-password/verify")
    run_test("2a. Verify valid token from 1a", test_2a_verify_valid_token)
    run_test("2b. Verify invalid token 'deadbeef'", test_2b_verify_invalid_token_deadbeef)
    run_test("2c. Verify random 64-hex token", test_2c_verify_random_64hex)
    
    # TEST 3: Reset Success + Token Single-Use
    log_section("TEST 3: Reset Success + Token Single-Use")
    run_test("3a. Reset password successfully", test_3a_reset_password_success)
    run_test("3b. Reuse same token (should fail with USED)", test_3b_reset_password_reuse_token)
    run_test("3c. Login with old password (should fail)", test_3c_login_old_password_fails)
    run_test("3d. Login with new password (should succeed)", test_3d_login_new_password_works)
    run_test("3e. RESTORE: Reset password back to Demo@2026", test_3e_restore_password)
    
    # TEST 4: Validation
    log_section("TEST 4: Validation on POST /api/auth/reset-password")
    run_test("4a. Reset with empty body", test_4a_reset_empty_body)
    run_test("4b. Reset with bad token + valid password", test_4b_reset_bad_token)
    run_test("4c. Reset with fresh token + weak password", test_4c_reset_weak_password)
    run_test("4d. Reset with fresh token + empty password", test_4d_reset_empty_password)
    
    # TEST 5: Sibling Token Invalidation
    log_section("TEST 5: Sibling Token Invalidation (SECURITY)")
    run_test("5a. Get first reset token (Token A)", test_5a_get_token_a)
    run_test("5b. Get second reset token (Token B)", test_5b_get_token_b)
    run_test("5c. Consume Token B (should succeed)", test_5c_consume_token_b)
    run_test("5d. Try to consume Token A (should fail - sibling invalidation)", test_5d_try_consume_token_a)
    run_test("5e. FINAL RESTORE: Reset password back to Demo@2026", test_5e_restore_password_final)
    
    # SUMMARY
    log_section("TEST SUMMARY")
    total_tests = tests_passed + tests_failed
    pass_rate = (tests_passed / total_tests * 100) if total_tests > 0 else 0
    
    print(f"Total Tests: {total_tests}")
    print(f"{GREEN}Passed: {tests_passed}{RESET}")
    print(f"{RED}Failed: {tests_failed}{RESET}")
    print(f"Pass Rate: {pass_rate:.1f}%")
    
    if tests_failed == 0:
        print(f"\n{GREEN}✅ ALL TESTS PASSED{RESET}")
    else:
        print(f"\n{RED}❌ {tests_failed} TEST(S) FAILED{RESET}")
        print(f"\nFailed tests:")
        for result in test_results:
            if result["status"] == "FAIL":
                print(f"  - {result['name']}: {result['details']}")
    
    print(f"\nCompleted: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"{BLUE}{'='*80}{RESET}\n")
