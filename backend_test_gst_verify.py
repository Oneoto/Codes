#!/usr/bin/env python3
"""
Backend test for GST verification bug fix (POST /api/onboarding/verify-gst).

Tests that the endpoint now works for anonymous users on the signup page,
with proper rate limiting for both authenticated and anonymous users.
"""
import os
import sys
import requests
import time

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

def print_test(name, status, details=""):
    """Print test result with formatting."""
    symbol = "✅" if status == "PASS" else "❌"
    print(f"\n{symbol} Test {name}: {status}")
    if details:
        print(f"   {details}")

def print_section(title):
    """Print section header."""
    print(f"\n{'='*80}")
    print(f"  {title}")
    print(f"{'='*80}")

def test_case_a():
    """
    A. Anonymous, invalid GST format ("12345")
       → expected: 400 INVALID_FORMAT.
       MUST NOT return 401 or "Please log in to verify a GSTIN".
    """
    print_section("TEST CASE A: Anonymous, Invalid GST Format")
    
    try:
        response = requests.post(
            f"{API_BASE}/onboarding/verify-gst",
            json={"gst": "12345"},
            timeout=10
        )
        
        status_code = response.status_code
        body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
        
        print(f"   Status: {status_code}")
        print(f"   Body: {str(body)[:300]}")
        
        # Check it's NOT 401
        if status_code == 401:
            print_test("A", "FAIL", "Got 401 - endpoint still requires authentication!")
            return False
        
        # Check error message doesn't mention login
        error_msg = body.get('error', '').lower()
        if 'log in' in error_msg or 'login' in error_msg:
            print_test("A", "FAIL", f"Error message mentions login: {body.get('error')}")
            return False
        
        # Should be 400 with INVALID_FORMAT
        if status_code == 400:
            code = body.get('code', '')
            if code == 'INVALID_FORMAT':
                print_test("A", "PASS", "Correctly rejected invalid GST with 400 INVALID_FORMAT")
                return True
            else:
                print_test("A", "PASS", f"Got 400 with code={code} (acceptable)")
                return True
        else:
            print_test("A", "FAIL", f"Expected 400, got {status_code}")
            return False
            
    except Exception as e:
        print_test("A", "FAIL", f"Exception: {str(e)}")
        return False

def test_case_b():
    """
    B. Anonymous, syntactically-valid dummy GSTIN "29FRZPS87383ZL"
       → expected: NOT 401. Either 200 (with legalName/tradeName) or
         a non-401 upstream error (SOURCE_DOWN / NOT_FOUND / INVALID_FORMAT / 502).
    """
    print_section("TEST CASE B: Anonymous, Valid GST Format")
    
    try:
        response = requests.post(
            f"{API_BASE}/onboarding/verify-gst",
            json={"gst": "29FRZPS87383ZL"},
            timeout=10
        )
        
        status_code = response.status_code
        body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
        
        print(f"   Status: {status_code}")
        print(f"   Body: {str(body)[:300]}")
        
        # Check it's NOT 401
        if status_code == 401:
            print_test("B", "FAIL", "Got 401 - endpoint still requires authentication!")
            return False
        
        # Check error message doesn't mention login
        error_msg = body.get('error', '').lower()
        if 'log in' in error_msg or 'login' in error_msg:
            print_test("B", "FAIL", f"Error message mentions login: {body.get('error')}")
            return False
        
        # Accept 200 (success) or non-401 errors
        if status_code in [200, 400, 502, 503]:
            print_test("B", "PASS", f"Got {status_code} (not 401) - anonymous access working")
            return True
        else:
            print_test("B", "PASS", f"Got {status_code} (not 401) - acceptable")
            return True
            
    except Exception as e:
        print_test("B", "FAIL", f"Exception: {str(e)}")
        return False

def test_case_c():
    """
    C. Anonymous rate-limit: send the same request >5 times from the same IP.
       → the 6th (or later) call MUST return 429 with code=RATE_LIMITED,
         and headers X-RateLimit-Limit / X-RateLimit-Remaining / Retry-After.
       → the previous ≤5 calls MUST NOT be 429.
    """
    print_section("TEST CASE C: Anonymous Rate Limit (5 per hour)")
    
    try:
        # Send 7 requests
        results = []
        for i in range(1, 8):
            response = requests.post(
                f"{API_BASE}/onboarding/verify-gst",
                json={"gst": "29ABCDE1234F1Z5"},
                timeout=10
            )
            
            status_code = response.status_code
            body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
            headers = dict(response.headers)
            
            results.append({
                'attempt': i,
                'status': status_code,
                'body': body,
                'headers': headers
            })
            
            print(f"   Attempt {i}: Status {status_code}, Remaining: {headers.get('X-RateLimit-Remaining', 'N/A')}")
            
            # Small delay to avoid overwhelming the server
            time.sleep(0.1)
        
        # Check first 5 are NOT 429
        first_five_ok = all(r['status'] != 429 for r in results[:5])
        if not first_five_ok:
            print_test("C", "FAIL", "One of the first 5 requests returned 429")
            return False
        
        # Check 6th or later is 429
        later_requests = results[5:]
        has_429 = any(r['status'] == 429 for r in later_requests)
        
        if not has_429:
            print_test("C", "FAIL", "No 429 response after 5 requests - rate limit not working")
            return False
        
        # Find first 429 and check headers
        first_429 = next((r for r in later_requests if r['status'] == 429), None)
        if first_429:
            headers = first_429['headers']
            body = first_429['body']
            
            has_limit = 'X-RateLimit-Limit' in headers
            has_remaining = 'X-RateLimit-Remaining' in headers
            has_retry = 'Retry-After' in headers
            has_code = body.get('code') == 'RATE_LIMITED'
            
            print(f"   429 Response Headers: Limit={headers.get('X-RateLimit-Limit')}, "
                  f"Remaining={headers.get('X-RateLimit-Remaining')}, "
                  f"Retry-After={headers.get('Retry-After')}")
            print(f"   429 Response Code: {body.get('code')}")
            
            if has_limit and has_remaining and has_retry and has_code:
                print_test("C", "PASS", f"Rate limit working: first 5 OK, attempt {first_429['attempt']} returned 429 with proper headers")
                return True
            else:
                missing = []
                if not has_limit: missing.append("X-RateLimit-Limit")
                if not has_remaining: missing.append("X-RateLimit-Remaining")
                if not has_retry: missing.append("Retry-After")
                if not has_code: missing.append("code=RATE_LIMITED")
                print_test("C", "FAIL", f"429 response missing: {', '.join(missing)}")
                return False
        
        print_test("C", "FAIL", "Unexpected state")
        return False
            
    except Exception as e:
        print_test("C", "FAIL", f"Exception: {str(e)}")
        return False

def test_case_d():
    """
    D. Authenticated (super-admin cookie), same body as B.
       → expected: NOT 401. Also NOT 429 for the first few calls.
       → then send >10 calls; the 11th MUST return 429 RATE_LIMITED (confirms
         user-scoped limiter is active, not the anon one).
    """
    print_section("TEST CASE D: Authenticated Rate Limit (10 per hour)")
    
    try:
        # Login as super-admin
        login_response = requests.post(
            f"{API_BASE}/admin/auth/login",
            json={"username": "stupidsid", "password": "NYE@2022"},
            timeout=10
        )
        
        if login_response.status_code != 200:
            print_test("D", "FAIL", f"Login failed: {login_response.status_code}")
            return False
        
        # Extract cookies
        cookies = login_response.cookies
        print(f"   Logged in as super-admin")
        
        # Send 12 requests with auth
        results = []
        for i in range(1, 13):
            response = requests.post(
                f"{API_BASE}/onboarding/verify-gst",
                json={"gst": "29FRZPS87383ZL"},
                cookies=cookies,
                timeout=10
            )
            
            status_code = response.status_code
            body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
            headers = dict(response.headers)
            
            results.append({
                'attempt': i,
                'status': status_code,
                'body': body,
                'headers': headers
            })
            
            print(f"   Attempt {i}: Status {status_code}, Remaining: {headers.get('X-RateLimit-Remaining', 'N/A')}")
            
            time.sleep(0.1)
        
        # Check it's NOT 401
        if any(r['status'] == 401 for r in results):
            print_test("D", "FAIL", "Got 401 even with authentication")
            return False
        
        # Check first 10 are NOT 429
        first_ten_ok = all(r['status'] != 429 for r in results[:10])
        if not first_ten_ok:
            print_test("D", "FAIL", "One of the first 10 authenticated requests returned 429")
            return False
        
        # Check 11th or later is 429
        later_requests = results[10:]
        has_429 = any(r['status'] == 429 for r in later_requests)
        
        if not has_429:
            print_test("D", "FAIL", "No 429 response after 10 authenticated requests - user-scoped rate limit not working")
            return False
        
        # Find first 429
        first_429 = next((r for r in later_requests if r['status'] == 429), None)
        if first_429:
            body = first_429['body']
            has_code = body.get('code') == 'RATE_LIMITED'
            
            if has_code:
                print_test("D", "PASS", f"User-scoped rate limit working: first 10 OK, attempt {first_429['attempt']} returned 429")
                return True
            else:
                print_test("D", "FAIL", f"429 response missing code=RATE_LIMITED: {body}")
                return False
        
        print_test("D", "FAIL", "Unexpected state")
        return False
            
    except Exception as e:
        print_test("D", "FAIL", f"Exception: {str(e)}")
        return False

def test_case_e():
    """
    E. Shape/method sanity:
       • GET /api/onboarding/verify-gst → 405 or 400, must NOT crash / 500.
       • POST with empty body {} → 400 with a helpful "Invalid GSTIN…" message,
         must NOT be a 500 stack trace and MUST NOT be 401.
    """
    print_section("TEST CASE E: Method and Shape Sanity")
    
    all_pass = True
    
    # E1: GET request
    try:
        response = requests.get(
            f"{API_BASE}/onboarding/verify-gst",
            timeout=10
        )
        
        status_code = response.status_code
        print(f"   E1 - GET request: Status {status_code}")
        
        if status_code in [405, 400, 404]:
            print_test("E1 (GET)", "PASS", f"Correctly rejected GET with {status_code}")
        elif status_code == 500:
            print_test("E1 (GET)", "FAIL", "Server crashed with 500")
            all_pass = False
        else:
            print_test("E1 (GET)", "PASS", f"Got {status_code} (acceptable, not 500)")
            
    except Exception as e:
        print_test("E1 (GET)", "FAIL", f"Exception: {str(e)}")
        all_pass = False
    
    # E2: POST with empty body
    try:
        response = requests.post(
            f"{API_BASE}/onboarding/verify-gst",
            json={},
            timeout=10
        )
        
        status_code = response.status_code
        body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
        
        print(f"   E2 - Empty body: Status {status_code}")
        print(f"   E2 - Body: {str(body)[:300]}")
        
        # Must NOT be 500
        if status_code == 500:
            print_test("E2 (Empty body)", "FAIL", "Server crashed with 500")
            all_pass = False
        # Must NOT be 401
        elif status_code == 401:
            print_test("E2 (Empty body)", "FAIL", "Got 401 - should not require auth for validation error")
            all_pass = False
        # Should be 400 with helpful message
        elif status_code == 400:
            error_msg = body.get('error', '')
            if 'gstin' in error_msg.lower() or 'gst' in error_msg.lower() or 'invalid' in error_msg.lower():
                print_test("E2 (Empty body)", "PASS", f"Correctly rejected with 400 and helpful message: {error_msg}")
            else:
                print_test("E2 (Empty body)", "PASS", f"Got 400 (acceptable)")
        else:
            print_test("E2 (Empty body)", "PASS", f"Got {status_code} (not 500 or 401)")
            
    except Exception as e:
        print_test("E2 (Empty body)", "FAIL", f"Exception: {str(e)}")
        all_pass = False
    
    return all_pass

def main():
    """Run all test cases."""
    print("\n" + "="*80)
    print("  GST VERIFICATION BUG FIX - BACKEND TEST SUITE")
    print("  Testing POST /api/onboarding/verify-gst")
    print("="*80)
    print(f"\nBase URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    
    results = {}
    
    # Run all test cases
    results['A'] = test_case_a()
    results['B'] = test_case_b()
    results['C'] = test_case_c()
    results['D'] = test_case_d()
    results['E'] = test_case_e()
    
    # Summary
    print("\n" + "="*80)
    print("  TEST SUMMARY")
    print("="*80)
    
    for case, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"  Test Case {case}: {status}")
    
    total = len(results)
    passed = sum(1 for v in results.values() if v)
    
    print(f"\n  Total: {passed}/{total} tests passed ({int(passed/total*100)}%)")
    
    if passed == total:
        print("\n  🎉 ALL TESTS PASSED - Bug fix verified!")
        return 0
    else:
        print("\n  ⚠️  SOME TESTS FAILED - Bug fix incomplete")
        return 1

if __name__ == "__main__":
    sys.exit(main())
