#!/usr/bin/env python3
"""
Super Admin Login Backend Contract Test
Tests the backend API contract after client-side navigation hardening.
"""

import os
import sys
import requests
import json
import time
from typing import Dict, Any, Optional

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
SUPER_ADMIN_USERNAME = "stupidsid"
SUPER_ADMIN_PASSWORD = "NYE@2022"
WRONG_PASSWORD = "wrong-password-here"

# ANSI colors for output
GREEN = '\033[92m'
RED = '\033[91m'
YELLOW = '\033[93m'
BLUE = '\033[94m'
RESET = '\033[0m'

def print_test(name: str):
    """Print test case header"""
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}TEST: {name}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")

def print_pass(msg: str):
    """Print pass message"""
    print(f"{GREEN}✅ PASS: {msg}{RESET}")

def print_fail(msg: str):
    """Print fail message"""
    print(f"{RED}❌ FAIL: {msg}{RESET}")

def print_info(msg: str):
    """Print info message"""
    print(f"{YELLOW}ℹ️  INFO: {msg}{RESET}")

def truncate_body(body: str, max_len: int = 300) -> str:
    """Truncate body to max_len characters"""
    if len(body) <= max_len:
        return body
    return body[:max_len] + "..."

def validate_jwt(token: str) -> bool:
    """Validate JWT format (three dot-separated segments)"""
    parts = token.split('.')
    return len(parts) == 3 and all(len(p) > 0 for p in parts)

def extract_cookies(response: requests.Response) -> Dict[str, str]:
    """Extract cookies from response"""
    cookies = {}
    for cookie in response.cookies:
        cookies[cookie.name] = cookie.value
    return cookies

def test_case_a() -> Optional[Dict[str, str]]:
    """
    Case A: POST /api/admin/auth/login with correct credentials
    Assert:
      - HTTP 200
      - JSON body has ok:true and user.role === 'admin'
      - Response includes TWO Set-Cookie headers: procur_at and procur_rt
      - Both tokens must be non-empty JWTs (three dot-separated segments)
    """
    print_test("Case A: Successful Super Admin Login")
    
    try:
        url = f"{API_BASE}/admin/auth/login"
        payload = {
            "username": SUPER_ADMIN_USERNAME,
            "password": SUPER_ADMIN_PASSWORD,
            "remember": True
        }
        
        print_info(f"POST {url}")
        print_info(f"Body: {json.dumps(payload, indent=2)}")
        
        response = requests.post(url, json=payload, timeout=10)
        
        print_info(f"Status: {response.status_code}")
        body = response.text
        print_info(f"Body: {truncate_body(body)}")
        
        # Assert HTTP 200
        if response.status_code != 200:
            print_fail(f"Expected status 200, got {response.status_code}")
            return None
        print_pass("Status code is 200")
        
        # Parse JSON
        try:
            data = response.json()
        except Exception as e:
            print_fail(f"Failed to parse JSON: {e}")
            return None
        
        # Assert ok:true
        if not data.get('ok'):
            print_fail(f"Expected ok:true, got ok:{data.get('ok')}")
            return None
        print_pass("Response has ok:true")
        
        # Assert user.role === 'admin'
        user = data.get('user', {})
        if user.get('role') != 'admin':
            print_fail(f"Expected user.role='admin', got '{user.get('role')}'")
            return None
        print_pass("user.role === 'admin'")
        
        # Extract cookies
        cookies = extract_cookies(response)
        print_info(f"Cookies received: {list(cookies.keys())}")
        
        # Assert procur_at cookie exists
        if 'procur_at' not in cookies:
            print_fail("Missing procur_at cookie")
            return None
        print_pass("procur_at cookie present")
        
        # Assert procur_rt cookie exists
        if 'procur_rt' not in cookies:
            print_fail("Missing procur_rt cookie")
            return None
        print_pass("procur_rt cookie present")
        
        # Validate JWT format for procur_at
        at_token = cookies['procur_at']
        if not validate_jwt(at_token):
            print_fail(f"procur_at is not a valid JWT: {at_token[:50]}...")
            return None
        print_pass(f"procur_at is valid JWT (3 segments)")
        
        # Validate JWT format for procur_rt
        rt_token = cookies['procur_rt']
        if not validate_jwt(rt_token):
            print_fail(f"procur_rt is not a valid JWT: {rt_token[:50]}...")
            return None
        print_pass(f"procur_rt is valid JWT (3 segments)")
        
        # Check Set-Cookie headers for security flags
        set_cookie_headers = response.headers.get_list('Set-Cookie') if hasattr(response.headers, 'get_list') else []
        if not set_cookie_headers:
            # Fallback: check raw headers
            set_cookie_headers = [v for k, v in response.raw.headers.items() if k.lower() == 'set-cookie']
        
        print_info(f"Set-Cookie headers count: {len(set_cookie_headers)}")
        for header in set_cookie_headers:
            cookie_name = header.split('=')[0]
            flags = []
            if 'Secure' in header:
                flags.append('Secure')
            if 'HttpOnly' in header:
                flags.append('HttpOnly')
            if 'SameSite=Lax' in header or 'SameSite=lax' in header:
                flags.append('SameSite=Lax')
            if 'Path=/' in header:
                flags.append('Path=/')
            print_info(f"  {cookie_name}: {', '.join(flags)}")
        
        print_pass("Case A: ALL ASSERTIONS PASSED")
        return cookies
        
    except Exception as e:
        print_fail(f"Exception: {e}")
        import traceback
        traceback.print_exc()
        return None

def test_case_b():
    """
    Case B: POST /api/admin/auth/login with WRONG password
    Assert:
      - HTTP NON-200 (401 or 400)
      - JSON body has ok:false with a helpful error string
      - NO auth cookies (no procur_at or procur_rt Set-Cookie)
    """
    print_test("Case B: Failed Login with Wrong Password")
    
    try:
        url = f"{API_BASE}/admin/auth/login"
        payload = {
            "username": SUPER_ADMIN_USERNAME,
            "password": WRONG_PASSWORD,
            "remember": True
        }
        
        print_info(f"POST {url}")
        print_info(f"Body: {json.dumps(payload, indent=2)}")
        
        response = requests.post(url, json=payload, timeout=10)
        
        print_info(f"Status: {response.status_code}")
        body = response.text
        print_info(f"Body: {truncate_body(body)}")
        
        # Assert HTTP NON-200 (401 or 400)
        if response.status_code == 200:
            print_fail(f"Expected non-200 status (401 or 400), got {response.status_code}")
            return False
        if response.status_code not in [400, 401, 429]:
            print_fail(f"Expected status 400/401/429, got {response.status_code}")
            return False
        print_pass(f"Status code is {response.status_code} (non-200)")
        
        # Parse JSON
        try:
            data = response.json()
        except Exception as e:
            print_fail(f"Failed to parse JSON: {e}")
            return False
        
        # Assert ok:false
        if data.get('ok') != False:
            print_fail(f"Expected ok:false, got ok:{data.get('ok')}")
            return False
        print_pass("Response has ok:false")
        
        # Assert error message exists
        error = data.get('error', '')
        if not error:
            print_fail("Expected error message, got empty string")
            return False
        print_pass(f"Error message present: '{error}'")
        
        # Assert NO auth cookies
        cookies = extract_cookies(response)
        if 'procur_at' in cookies:
            print_fail("Unexpected procur_at cookie in failed login")
            return False
        if 'procur_rt' in cookies:
            print_fail("Unexpected procur_rt cookie in failed login")
            return False
        print_pass("No auth cookies (procur_at, procur_rt) in response")
        
        print_pass("Case B: ALL ASSERTIONS PASSED")
        return True
        
    except Exception as e:
        print_fail(f"Exception: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_case_c(cookies: Dict[str, str]):
    """
    Case C: GET /api/auth/me WITH the cookies from Case A
    Assert:
      - HTTP 200
      - JSON body has ok:true, authenticated:true, user.role === 'admin'
    """
    print_test("Case C: GET /api/auth/me with valid cookies")
    
    if not cookies:
        print_fail("No cookies provided from Case A")
        return False
    
    try:
        url = f"{API_BASE}/auth/me"
        
        print_info(f"GET {url}")
        print_info(f"Cookies: {list(cookies.keys())}")
        
        response = requests.get(url, cookies=cookies, timeout=10)
        
        print_info(f"Status: {response.status_code}")
        body = response.text
        print_info(f"Body: {truncate_body(body)}")
        
        # Assert HTTP 200
        if response.status_code != 200:
            print_fail(f"Expected status 200, got {response.status_code}")
            return False
        print_pass("Status code is 200")
        
        # Parse JSON
        try:
            data = response.json()
        except Exception as e:
            print_fail(f"Failed to parse JSON: {e}")
            return False
        
        # Assert ok:true
        if not data.get('ok'):
            print_fail(f"Expected ok:true, got ok:{data.get('ok')}")
            return False
        print_pass("Response has ok:true")
        
        # Assert authenticated:true
        if not data.get('authenticated'):
            print_fail(f"Expected authenticated:true, got authenticated:{data.get('authenticated')}")
            return False
        print_pass("authenticated:true")
        
        # Assert user.role === 'admin'
        user = data.get('user', {})
        if user.get('role') != 'admin':
            print_fail(f"Expected user.role='admin', got '{user.get('role')}'")
            return False
        print_pass("user.role === 'admin'")
        
        print_pass("Case C: ALL ASSERTIONS PASSED")
        return True
        
    except Exception as e:
        print_fail(f"Exception: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_case_d():
    """
    Case D: GET /api/auth/me without any cookies
    Assert:
      - HTTP 200 or 401 — but MUST NOT be a 500 crash
      - JSON body must indicate not-authenticated (ok:false OR authenticated:false)
    """
    print_test("Case D: GET /api/auth/me without cookies")
    
    try:
        url = f"{API_BASE}/auth/me"
        
        print_info(f"GET {url}")
        print_info("No cookies sent")
        
        response = requests.get(url, timeout=10)
        
        print_info(f"Status: {response.status_code}")
        body = response.text
        print_info(f"Body: {truncate_body(body)}")
        
        # Assert NOT 500
        if response.status_code == 500:
            print_fail("Server crashed with 500 error")
            return False
        print_pass(f"Status code is {response.status_code} (not 500)")
        
        # Assert 200 or 401
        if response.status_code not in [200, 401]:
            print_fail(f"Expected status 200 or 401, got {response.status_code}")
            return False
        print_pass(f"Status code is {response.status_code} (200 or 401)")
        
        # Parse JSON
        try:
            data = response.json()
        except Exception as e:
            print_fail(f"Failed to parse JSON: {e}")
            return False
        
        # Assert not-authenticated (ok:false OR authenticated:false)
        ok = data.get('ok')
        authenticated = data.get('authenticated')
        
        if ok == False or authenticated == False:
            print_pass(f"Response indicates not-authenticated (ok:{ok}, authenticated:{authenticated})")
        else:
            print_fail(f"Expected not-authenticated, got ok:{ok}, authenticated:{authenticated}")
            return False
        
        print_pass("Case D: ALL ASSERTIONS PASSED")
        return True
        
    except Exception as e:
        print_fail(f"Exception: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_case_e():
    """
    Case E: Rate-limit sanity — fire 15 login POSTs with WRONG password
    Assert:
      - At least one late request should return 429 with code:'RATE_LIMITED'
      - Non-blocking: if the limiter is intentionally lenient, still report what you observed
    """
    print_test("Case E: Rate-limit test (15 failed login attempts)")
    
    try:
        url = f"{API_BASE}/admin/auth/login"
        payload = {
            "username": SUPER_ADMIN_USERNAME,
            "password": WRONG_PASSWORD,
            "remember": True
        }
        
        print_info(f"Firing 15 POST requests to {url}")
        print_info(f"Body: {json.dumps(payload, indent=2)}")
        
        results = []
        rate_limited = False
        
        for i in range(1, 16):
            response = requests.post(url, json=payload, timeout=10)
            status = response.status_code
            
            try:
                data = response.json()
                code = data.get('code', '')
            except Exception:
                code = ''
            
            results.append((i, status, code))
            print_info(f"  Request #{i}: Status {status}, Code: '{code}'")
            
            if status == 429:
                rate_limited = True
                if code == 'RATE_LIMITED' or code == 'LOCKED':
                    print_pass(f"Request #{i} returned 429 with code:'{code}'")
            
            # Small delay to avoid overwhelming the server
            time.sleep(0.1)
        
        # Report summary
        status_counts = {}
        for _, status, _ in results:
            status_counts[status] = status_counts.get(status, 0) + 1
        
        print_info(f"Summary: {status_counts}")
        
        if rate_limited:
            print_pass("Rate limiting is working (at least one 429 response)")
        else:
            print_info("No 429 responses observed. Rate limiter may be lenient or disabled.")
            print_info("This is non-blocking as per test spec.")
        
        print_pass("Case E: TEST COMPLETE (non-blocking)")
        return True
        
    except Exception as e:
        print_fail(f"Exception: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_case_f(cookies: Dict[str, str]):
    """
    Case F: Session persistence — using the cookies from Case A, GET a protected
    admin endpoint that we know works (e.g. GET /api/admin/dashboard OR
    GET /api/admin/community-members).
    Assert:
      - HTTP 200 with a non-error body
      - MUST NOT 401 with cookies present
    """
    print_test("Case F: Session persistence on protected admin endpoint")
    
    if not cookies:
        print_fail("No cookies provided from Case A")
        return False
    
    try:
        # Try /api/admin/dashboard first
        url = f"{API_BASE}/admin/dashboard"
        
        print_info(f"GET {url}")
        print_info(f"Cookies: {list(cookies.keys())}")
        
        response = requests.get(url, cookies=cookies, timeout=10)
        
        print_info(f"Status: {response.status_code}")
        body = response.text
        print_info(f"Body: {truncate_body(body)}")
        
        # Assert NOT 401
        if response.status_code == 401:
            print_fail("Got 401 with valid cookies - session not persisting")
            return False
        print_pass("Status is not 401 (session persisting)")
        
        # Assert HTTP 200
        if response.status_code != 200:
            print_fail(f"Expected status 200, got {response.status_code}")
            return False
        print_pass("Status code is 200")
        
        # Parse JSON and check for non-error body
        try:
            data = response.json()
            if data.get('ok') == False:
                print_fail(f"Response has ok:false with error: {data.get('error')}")
                return False
            print_pass("Response body is non-error (ok:true)")
        except Exception as e:
            print_fail(f"Failed to parse JSON: {e}")
            return False
        
        print_pass("Case F: ALL ASSERTIONS PASSED")
        return True
        
    except Exception as e:
        print_fail(f"Exception: {e}")
        import traceback
        traceback.print_exc()
        return False

def main():
    """Run all test cases"""
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}SUPER ADMIN LOGIN BACKEND CONTRACT TEST{RESET}")
    print(f"{BLUE}Base URL: {BASE_URL}{RESET}")
    print(f"{BLUE}API Base: {API_BASE}{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")
    
    results = {}
    
    # Case A: Successful login
    cookies = test_case_a()
    results['A'] = cookies is not None
    
    # Case B: Failed login
    results['B'] = test_case_b()
    
    # Case C: GET /api/auth/me with cookies (only if Case A passed)
    if cookies:
        results['C'] = test_case_c(cookies)
    else:
        print_test("Case C: SKIPPED (Case A failed)")
        results['C'] = False
    
    # Case D: GET /api/auth/me without cookies
    results['D'] = test_case_d()
    
    # Case E: Rate-limit test
    results['E'] = test_case_e()
    
    # Case F: Session persistence (only if Case A passed)
    if cookies:
        results['F'] = test_case_f(cookies)
    else:
        print_test("Case F: SKIPPED (Case A failed)")
        results['F'] = False
    
    # Summary
    print(f"\n{BLUE}{'='*80}{RESET}")
    print(f"{BLUE}TEST SUMMARY{RESET}")
    print(f"{BLUE}{'='*80}{RESET}")
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for case, result in results.items():
        status = f"{GREEN}✅ PASS{RESET}" if result else f"{RED}❌ FAIL{RESET}"
        print(f"Case {case}: {status}")
    
    print(f"\n{BLUE}Total: {passed}/{total} tests passed{RESET}")
    
    if passed == total:
        print(f"{GREEN}{'='*80}{RESET}")
        print(f"{GREEN}ALL TESTS PASSED ✅{RESET}")
        print(f"{GREEN}{'='*80}{RESET}")
        return 0
    else:
        print(f"{RED}{'='*80}{RESET}")
        print(f"{RED}SOME TESTS FAILED ❌{RESET}")
        print(f"{RED}{'='*80}{RESET}")
        return 1

if __name__ == '__main__':
    sys.exit(main())
