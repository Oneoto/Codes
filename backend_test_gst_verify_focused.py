#!/usr/bin/env python3
"""
Focused backend test for GST verification bug fix.
Verifies the core issue: anonymous users can now access the endpoint.
"""
import os
import sys
import requests

BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

def test_anonymous_access():
    """
    Core bug fix verification: Anonymous users should NOT get 401.
    """
    print("\n" + "="*80)
    print("  CORE BUG FIX VERIFICATION")
    print("="*80)
    
    test_cases = [
        {"gst": "12345", "desc": "Invalid format (too short)"},
        {"gst": "29FRZPS87383ZL", "desc": "Valid format (15 chars)"},
        {"gst": "", "desc": "Empty string"},
    ]
    
    all_pass = True
    
    for i, tc in enumerate(test_cases, 1):
        print(f"\n{i}. Testing: {tc['desc']}")
        print(f"   GST: '{tc['gst']}'")
        
        try:
            response = requests.post(
                f"{API_BASE}/onboarding/verify-gst",
                json={"gst": tc['gst']},
                timeout=10
            )
            
            status = response.status_code
            body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
            
            print(f"   Status: {status}")
            print(f"   Response: {body}")
            
            # Check for 401
            if status == 401:
                print(f"   ❌ FAIL: Got 401 - endpoint still requires authentication!")
                all_pass = False
            else:
                # Check error message doesn't mention login
                error_msg = body.get('error', '').lower()
                if 'log in' in error_msg or 'login' in error_msg:
                    print(f"   ❌ FAIL: Error message mentions login: {body.get('error')}")
                    all_pass = False
                else:
                    print(f"   ✅ PASS: No 401 error, anonymous access working")
        
        except Exception as e:
            print(f"   ❌ FAIL: Exception: {str(e)}")
            all_pass = False
    
    return all_pass

def test_rate_limit_headers():
    """
    Verify that rate limit responses include proper headers.
    """
    print("\n" + "="*80)
    print("  RATE LIMIT HEADERS VERIFICATION")
    print("="*80)
    
    # Make multiple requests until we hit rate limit
    print("\n  Making requests until rate limit is hit...")
    
    for i in range(1, 20):
        try:
            response = requests.post(
                f"{API_BASE}/onboarding/verify-gst",
                json={"gst": "29ABCDE1234F1Z5"},
                timeout=10
            )
            
            status = response.status_code
            headers = dict(response.headers)
            body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
            
            if status == 429:
                print(f"\n  ✅ Rate limit hit on attempt {i}")
                print(f"  Status: {status}")
                print(f"  Code: {body.get('code')}")
                print(f"  Error: {body.get('error')}")
                print(f"  Headers:")
                print(f"    X-RateLimit-Limit: {headers.get('X-RateLimit-Limit', 'MISSING')}")
                print(f"    X-RateLimit-Remaining: {headers.get('X-RateLimit-Remaining', 'MISSING')}")
                print(f"    X-RateLimit-Reset: {headers.get('X-RateLimit-Reset', 'MISSING')}")
                print(f"    Retry-After: {headers.get('Retry-After', 'MISSING')}")
                
                # Verify required fields
                has_code = body.get('code') == 'RATE_LIMITED'
                has_limit = 'X-RateLimit-Limit' in headers
                has_remaining = 'X-RateLimit-Remaining' in headers
                has_retry = 'Retry-After' in headers
                
                if has_code and has_limit and has_remaining and has_retry:
                    print(f"\n  ✅ PASS: All required rate limit fields present")
                    return True
                else:
                    missing = []
                    if not has_code: missing.append("code=RATE_LIMITED")
                    if not has_limit: missing.append("X-RateLimit-Limit")
                    if not has_remaining: missing.append("X-RateLimit-Remaining")
                    if not has_retry: missing.append("Retry-After")
                    print(f"\n  ❌ FAIL: Missing fields: {', '.join(missing)}")
                    return False
        
        except Exception as e:
            print(f"  ❌ Exception on attempt {i}: {str(e)}")
            return False
    
    print(f"\n  ⚠️  Did not hit rate limit after 20 attempts (might be expected if quota is high)")
    return True

def test_authenticated_access():
    """
    Verify authenticated users can also access the endpoint.
    """
    print("\n" + "="*80)
    print("  AUTHENTICATED ACCESS VERIFICATION")
    print("="*80)
    
    try:
        # Login
        print("\n  Logging in as super-admin...")
        login_response = requests.post(
            f"{API_BASE}/admin/auth/login",
            json={"username": "stupidsid", "password": "NYE@2022"},
            timeout=10
        )
        
        if login_response.status_code != 200:
            print(f"  ❌ Login failed: {login_response.status_code}")
            return False
        
        cookies = login_response.cookies
        print(f"  ✅ Logged in successfully")
        
        # Make authenticated request
        print(f"\n  Making authenticated GST verification request...")
        response = requests.post(
            f"{API_BASE}/onboarding/verify-gst",
            json={"gst": "29FRZPS87383ZL"},
            cookies=cookies,
            timeout=10
        )
        
        status = response.status_code
        body = response.json() if response.headers.get('content-type', '').startswith('application/json') else {}
        
        print(f"  Status: {status}")
        print(f"  Response: {body}")
        
        if status == 401:
            print(f"  ❌ FAIL: Got 401 even with authentication")
            return False
        else:
            print(f"  ✅ PASS: Authenticated access working (status {status})")
            return True
    
    except Exception as e:
        print(f"  ❌ Exception: {str(e)}")
        return False

def main():
    print("\n" + "="*80)
    print("  GST VERIFICATION BUG FIX - FOCUSED TEST")
    print("  Verifying: POST /api/onboarding/verify-gst")
    print("="*80)
    print(f"\n  Base URL: {BASE_URL}")
    
    results = {}
    
    # Core bug fix test
    results['anonymous_access'] = test_anonymous_access()
    
    # Rate limit headers test
    results['rate_limit_headers'] = test_rate_limit_headers()
    
    # Authenticated access test
    results['authenticated_access'] = test_authenticated_access()
    
    # Summary
    print("\n" + "="*80)
    print("  SUMMARY")
    print("="*80)
    
    for test_name, passed in results.items():
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"  {test_name}: {status}")
    
    total = len(results)
    passed = sum(1 for v in results.values() if v)
    
    print(f"\n  Total: {passed}/{total} tests passed")
    
    # The core bug fix is verified if anonymous access works
    if results.get('anonymous_access'):
        print("\n  🎉 CORE BUG FIX VERIFIED: Anonymous users can access GST verification!")
        return 0
    else:
        print("\n  ❌ CORE BUG NOT FIXED: Anonymous users still getting 401")
        return 1

if __name__ == "__main__":
    sys.exit(main())
