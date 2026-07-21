#!/usr/bin/env python3
"""
Backend API Sanity Tests - Deployment Bug Fix Verification
Tests that Suspense boundary changes didn't break backend APIs
"""

import requests
import json
from datetime import datetime

# Base URL from .env
BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def test_retailer_login():
    """Test POST /api/auth/login with retailer credentials"""
    print("=" * 80)
    print("TEST 1: Retailer Login (POST /api/auth/login)")
    print("=" * 80)
    
    try:
        url = f"{BASE_URL}/auth/login"
        payload = {
            "email": "demo@procur.in",
            "password": "Demo@2026"
        }
        
        response = requests.post(url, json=payload)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        
        # Check for success
        passed = (
            response.status_code == 200 and
            response.json().get("ok") == True and
            "Set-Cookie" in response.headers
        )
        
        cookies = response.cookies.get_dict()
        has_cookies = "procur_at" in cookies or "procur_rt" in cookies
        
        print_test(
            "Retailer login",
            passed and has_cookies,
            f"Status: {response.status_code}, Cookies: {list(cookies.keys())}"
        )
        
        return passed and has_cookies, response.cookies
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        print_test("Retailer login", False, f"Exception: {str(e)}")
        return False, None

def test_admin_login():
    """Test POST /api/admin/auth/login with admin credentials"""
    print("=" * 80)
    print("TEST 2: Admin Login (POST /api/admin/auth/login)")
    print("=" * 80)
    
    try:
        url = f"{BASE_URL}/admin/auth/login"
        payload = {
            "username": "stupidsid",
            "password": "NYE@2022"
        }
        
        response = requests.post(url, json=payload)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        
        # Check for success
        passed = (
            response.status_code == 200 and
            response.json().get("ok") == True and
            "Set-Cookie" in response.headers
        )
        
        cookies = response.cookies.get_dict()
        has_cookies = "procur_at" in cookies or "procur_rt" in cookies
        
        print_test(
            "Admin login",
            passed and has_cookies,
            f"Status: {response.status_code}, Cookies: {list(cookies.keys())}"
        )
        
        return passed and has_cookies, response.cookies
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        print_test("Admin login", False, f"Exception: {str(e)}")
        return False, None

def test_community_register():
    """Test POST /api/community/register (public endpoint)"""
    print("=" * 80)
    print("TEST 3: Community Register (POST /api/community/register)")
    print("=" * 80)
    
    try:
        url = f"{BASE_URL}/community/register"
        
        # Generate unique email with timestamp
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        payload = {
            "fullName": f"Test User {timestamp}",
            "email": f"test.{timestamp}@example.com",
            "phone": f"98765{timestamp[-5:]}",
            "organisation": f"Test Business {timestamp}",
            "city": "Mumbai",
            "state": "Maharashtra",
            "memberType": "Retailer",
            "primaryInterest": "Retail Growth",
            "experienceStage": "Established",
            "consent": True
        }
        
        print(f"Payload: {json.dumps(payload, indent=2)}")
        
        response = requests.post(url, json=payload)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        
        # Check for success (201 or 200)
        passed = response.status_code in [200, 201] and response.json().get("ok") == True
        
        print_test(
            "Community register (valid submission)",
            passed,
            f"Status: {response.status_code}"
        )
        
        # Test duplicate submission (should return 409)
        print("\nTesting duplicate submission (should return 409)...")
        response2 = requests.post(url, json=payload)
        print(f"Status: {response2.status_code}")
        print(f"Response: {json.dumps(response2.json(), indent=2)}")
        
        duplicate_handled = response2.status_code == 409
        
        print_test(
            "Community register (duplicate rejection)",
            duplicate_handled,
            f"Status: {response2.status_code}"
        )
        
        return passed and duplicate_handled
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        print_test("Community register", False, f"Exception: {str(e)}")
        return False

def test_health_check():
    """Test GET /api/health"""
    print("=" * 80)
    print("TEST 4: Health Check (GET /api/health)")
    print("=" * 80)
    
    try:
        url = f"{BASE_URL}/health"
        
        response = requests.get(url)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)}")
        
        data = response.json()
        
        # Check for expected structure
        passed = (
            response.status_code == 200 and
            data.get("overallStatus") == "operational" and
            "services" in data and
            len(data.get("services", [])) == 13 and
            "incidents" in data and
            "scheduledMaintenance" in data
        )
        
        print_test(
            "Health check",
            passed,
            f"Status: {response.status_code}, Services: {len(data.get('services', []))}, Overall: {data.get('overallStatus')}"
        )
        
        return passed
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        print_test("Health check", False, f"Exception: {str(e)}")
        return False

def test_admin_community_members(admin_cookies):
    """Test GET /api/admin/community-members with admin cookie"""
    print("=" * 80)
    print("TEST 5: Admin Community Members (GET /api/admin/community-members)")
    print("=" * 80)
    
    if not admin_cookies:
        print("SKIP: No admin cookies available")
        print_test("Admin community members", False, "No admin cookies")
        return False
    
    try:
        url = f"{BASE_URL}/admin/community-members"
        
        response = requests.get(url, cookies=admin_cookies)
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)[:500]}...")  # Truncate long response
        
        data = response.json()
        
        # Check for expected structure
        passed = (
            response.status_code == 200 and
            data.get("ok") == True and
            "items" in data and
            "counts" in data and
            "facets" in data
        )
        
        print_test(
            "Admin community members",
            passed,
            f"Status: {response.status_code}, Items: {len(data.get('items', []))}"
        )
        
        return passed
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        print_test("Admin community members", False, f"Exception: {str(e)}")
        return False

def main():
    """Run all backend sanity tests"""
    print("\n" + "=" * 80)
    print("BACKEND API SANITY TESTS - DEPLOYMENT BUG FIX VERIFICATION")
    print("Testing that Suspense boundary changes didn't break backend APIs")
    print("=" * 80 + "\n")
    
    results = []
    
    # Test 1: Retailer login
    retailer_login_passed, retailer_cookies = test_retailer_login()
    results.append(("Retailer Login", retailer_login_passed))
    
    # Test 2: Admin login
    admin_login_passed, admin_cookies = test_admin_login()
    results.append(("Admin Login", admin_login_passed))
    
    # Test 3: Community register
    community_register_passed = test_community_register()
    results.append(("Community Register", community_register_passed))
    
    # Test 4: Health check
    health_check_passed = test_health_check()
    results.append(("Health Check", health_check_passed))
    
    # Test 5: Admin community members
    admin_community_passed = test_admin_community_members(admin_cookies)
    results.append(("Admin Community Members", admin_community_passed))
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    passed_count = sum(1 for _, passed in results if passed)
    total_count = len(results)
    
    for name, passed in results:
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{status}: {name}")
    
    print("\n" + "=" * 80)
    print(f"TOTAL: {passed_count}/{total_count} tests passed ({passed_count/total_count*100:.1f}%)")
    print("=" * 80 + "\n")
    
    return passed_count == total_count

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
