#!/usr/bin/env python3
"""
Comprehensive backend API tests for Procur B2B RFQ endpoints.
Tests authentication, RFQ creation, listing, retrieval, and validation.
"""
import requests
import json
import sys
from datetime import datetime, timedelta

# Base URL from environment
BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"

# Test user credentials
TEST_USER = {
    "email": "retailer@test.com",
    "password": "Test@1234",
    "role": "retailer"
}

# Session storage
session_cookies = None

def log_test(test_name, passed, details=""):
    """Log test results"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {test_name}")
    if details:
        print(f"  Details: {details}")
    return passed

def test_health_check():
    """Test 1: Health check endpoint"""
    try:
        resp = requests.get(f"{BASE_URL}", timeout=10)
        data = resp.json()
        passed = resp.status_code == 200 and data.get("ok") == True
        return log_test("Health Check (GET /api)", passed, 
                       f"Status: {resp.status_code}, Response: {data}")
    except Exception as e:
        return log_test("Health Check (GET /api)", False, f"Error: {str(e)}")

def test_login():
    """Test 2: Login with test user"""
    global session_cookies
    try:
        resp = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": TEST_USER["email"], "password": TEST_USER["password"]},
            timeout=10
        )
        data = resp.json()
        
        # Store cookies for subsequent requests
        if resp.status_code == 200 and data.get("ok"):
            session_cookies = resp.cookies
            passed = True
            details = f"Status: {resp.status_code}, User: {data.get('user', {}).get('email')}"
        else:
            passed = False
            details = f"Status: {resp.status_code}, Response: {data}"
        
        return log_test("Login (POST /api/auth/login)", passed, details)
    except Exception as e:
        return log_test("Login (POST /api/auth/login)", False, f"Error: {str(e)}")

def test_auth_me():
    """Test 3: Get current user (smoke test)"""
    try:
        resp = requests.get(f"{BASE_URL}/auth/me", cookies=session_cookies, timeout=10)
        data = resp.json()
        passed = resp.status_code == 200 and data.get("authenticated") == True
        return log_test("Get Current User (GET /api/auth/me)", passed,
                       f"Status: {resp.status_code}, User: {data.get('user', {}).get('email')}")
    except Exception as e:
        return log_test("Get Current User (GET /api/auth/me)", False, f"Error: {str(e)}")

def test_create_rfq_authenticated():
    """Test 4: Create RFQ with authentication"""
    try:
        payload = {
            "product": {
                "id": "SKU-01000",
                "name": "Sports Runner Pro",
                "slug": "sports-runner-pro",
                "image": "/products/sports.jpg",
                "category": "Sports Shoes",
                "categorySlug": "sports-shoes"
            },
            "manufacturer": {
                "id": "agarwal",
                "name": "Agarwal Footwear",
                "location": "Agra, UP",
                "verified": True
            },
            "quantity": 100,
            "targetPrice": 240,
            "requiredBy": "2026-08-15",
            "notes": "60/40 colour ratio.",
            "variant": {"color": "White", "size": "UK 8"}
        }
        
        resp = requests.post(
            f"{BASE_URL}/rfqs",
            json=payload,
            cookies=session_cookies,
            timeout=10
        )
        data = resp.json()
        
        # Verify response structure
        passed = (
            resp.status_code == 201 and
            data.get("ok") == True and
            "rfq" in data and
            "id" in data["rfq"] and
            "rfqNumber" in data["rfq"] and
            data["rfq"]["status"] == "submitted" and
            data["rfq"]["rfqNumber"].startswith("RFQ-")
        )
        
        details = f"Status: {resp.status_code}, RFQ Number: {data.get('rfq', {}).get('rfqNumber')}, ID: {data.get('rfq', {}).get('id')}"
        
        # Store RFQ ID for later tests
        if passed:
            global created_rfq_id, created_rfq_number
            created_rfq_id = data["rfq"]["id"]
            created_rfq_number = data["rfq"]["rfqNumber"]
        
        return log_test("Create RFQ (POST /api/rfqs) - Authenticated", passed, details)
    except Exception as e:
        return log_test("Create RFQ (POST /api/rfqs) - Authenticated", False, f"Error: {str(e)}")

def test_create_rfq_unauthenticated():
    """Test 5: Create RFQ without authentication - expect 401"""
    try:
        payload = {
            "product": {"id": "SKU-01000", "name": "Test Product"},
            "manufacturer": {"id": "test", "name": "Test Manufacturer"},
            "quantity": 50,
            "requiredBy": "2026-08-15"
        }
        
        resp = requests.post(f"{BASE_URL}/rfqs", json=payload, timeout=10)
        data = resp.json()
        
        passed = resp.status_code == 401 and data.get("ok") == False
        return log_test("Create RFQ (POST /api/rfqs) - Unauthenticated", passed,
                       f"Status: {resp.status_code}, Response: {data}")
    except Exception as e:
        return log_test("Create RFQ (POST /api/rfqs) - Unauthenticated", False, f"Error: {str(e)}")

def test_create_rfq_empty_body():
    """Test 6: Create RFQ with empty body - expect 400 VALIDATION"""
    try:
        resp = requests.post(
            f"{BASE_URL}/rfqs",
            json={},
            cookies=session_cookies,
            timeout=10
        )
        data = resp.json()
        
        passed = (
            resp.status_code == 400 and
            data.get("ok") == False and
            data.get("code") == "VALIDATION"
        )
        return log_test("Create RFQ - Empty Body", passed,
                       f"Status: {resp.status_code}, Code: {data.get('code')}, Error: {data.get('error')}")
    except Exception as e:
        return log_test("Create RFQ - Empty Body", False, f"Error: {str(e)}")

def test_create_rfq_missing_quantity():
    """Test 7: Create RFQ missing quantity - expect 400 VALIDATION"""
    try:
        payload = {
            "product": {"id": "SKU-01000", "name": "Test Product"},
            "manufacturer": {"id": "test", "name": "Test Manufacturer"},
            "requiredBy": "2026-08-15"
        }
        
        resp = requests.post(
            f"{BASE_URL}/rfqs",
            json=payload,
            cookies=session_cookies,
            timeout=10
        )
        data = resp.json()
        
        passed = (
            resp.status_code == 400 and
            data.get("ok") == False and
            data.get("code") == "VALIDATION"
        )
        return log_test("Create RFQ - Missing Quantity", passed,
                       f"Status: {resp.status_code}, Code: {data.get('code')}, Error: {data.get('error')}")
    except Exception as e:
        return log_test("Create RFQ - Missing Quantity", False, f"Error: {str(e)}")

def test_create_rfq_missing_required_by():
    """Test 8: Create RFQ missing requiredBy - expect 400 VALIDATION"""
    try:
        payload = {
            "product": {"id": "SKU-01000", "name": "Test Product"},
            "manufacturer": {"id": "test", "name": "Test Manufacturer"},
            "quantity": 100
        }
        
        resp = requests.post(
            f"{BASE_URL}/rfqs",
            json=payload,
            cookies=session_cookies,
            timeout=10
        )
        data = resp.json()
        
        passed = (
            resp.status_code == 400 and
            data.get("ok") == False and
            data.get("code") == "VALIDATION"
        )
        return log_test("Create RFQ - Missing RequiredBy", passed,
                       f"Status: {resp.status_code}, Code: {data.get('code')}, Error: {data.get('error')}")
    except Exception as e:
        return log_test("Create RFQ - Missing RequiredBy", False, f"Error: {str(e)}")

def test_create_rfq_zero_quantity():
    """Test 9: Create RFQ with quantity 0 - expect 400 VALIDATION"""
    try:
        payload = {
            "product": {"id": "SKU-01000", "name": "Test Product"},
            "manufacturer": {"id": "test", "name": "Test Manufacturer"},
            "quantity": 0,
            "requiredBy": "2026-08-15"
        }
        
        resp = requests.post(
            f"{BASE_URL}/rfqs",
            json=payload,
            cookies=session_cookies,
            timeout=10
        )
        data = resp.json()
        
        passed = (
            resp.status_code == 400 and
            data.get("ok") == False and
            data.get("code") == "VALIDATION"
        )
        return log_test("Create RFQ - Zero Quantity", passed,
                       f"Status: {resp.status_code}, Code: {data.get('code')}, Error: {data.get('error')}")
    except Exception as e:
        return log_test("Create RFQ - Zero Quantity", False, f"Error: {str(e)}")

def test_list_rfqs_authenticated():
    """Test 10: List RFQs with authentication"""
    try:
        resp = requests.get(f"{BASE_URL}/rfqs", cookies=session_cookies, timeout=10)
        data = resp.json()
        
        passed = (
            resp.status_code == 200 and
            data.get("ok") == True and
            "rfqs" in data and
            "counts" in data and
            isinstance(data["rfqs"], list) and
            "total" in data["counts"] and
            "pending" in data["counts"]
        )
        
        # Verify the created RFQ is in the list
        if passed and created_rfq_id:
            rfq_found = any(rfq.get("id") == created_rfq_id for rfq in data["rfqs"])
            if rfq_found:
                details = f"Status: {resp.status_code}, Total RFQs: {data['counts']['total']}, Pending: {data['counts']['pending']}, Created RFQ found: Yes"
            else:
                passed = False
                details = f"Created RFQ (ID: {created_rfq_id}) not found in list"
        else:
            details = f"Status: {resp.status_code}, Total RFQs: {data.get('counts', {}).get('total')}"
        
        return log_test("List RFQs (GET /api/rfqs) - Authenticated", passed, details)
    except Exception as e:
        return log_test("List RFQs (GET /api/rfqs) - Authenticated", False, f"Error: {str(e)}")

def test_list_rfqs_unauthenticated():
    """Test 11: List RFQs without authentication - expect 401"""
    try:
        resp = requests.get(f"{BASE_URL}/rfqs", timeout=10)
        data = resp.json()
        
        passed = resp.status_code == 401 and data.get("ok") == False
        return log_test("List RFQs (GET /api/rfqs) - Unauthenticated", passed,
                       f"Status: {resp.status_code}, Response: {data}")
    except Exception as e:
        return log_test("List RFQs (GET /api/rfqs) - Unauthenticated", False, f"Error: {str(e)}")

def test_get_rfq_count():
    """Test 12: Get RFQ count"""
    try:
        resp = requests.get(f"{BASE_URL}/rfqs/count", cookies=session_cookies, timeout=10)
        data = resp.json()
        
        passed = (
            resp.status_code == 200 and
            data.get("ok") == True and
            "total" in data and
            "pending" in data and
            isinstance(data["total"], int) and
            isinstance(data["pending"], int)
        )
        return log_test("Get RFQ Count (GET /api/rfqs/count)", passed,
                       f"Status: {resp.status_code}, Total: {data.get('total')}, Pending: {data.get('pending')}")
    except Exception as e:
        return log_test("Get RFQ Count (GET /api/rfqs/count)", False, f"Error: {str(e)}")

def test_get_rfq_by_id():
    """Test 13: Get specific RFQ by ID"""
    try:
        if not created_rfq_id:
            return log_test("Get RFQ by ID (GET /api/rfqs/{id})", False, "No RFQ ID available from previous test")
        
        resp = requests.get(f"{BASE_URL}/rfqs/{created_rfq_id}", cookies=session_cookies, timeout=10)
        data = resp.json()
        
        passed = (
            resp.status_code == 200 and
            data.get("ok") == True and
            "rfq" in data and
            data["rfq"]["id"] == created_rfq_id
        )
        return log_test("Get RFQ by ID (GET /api/rfqs/{id})", passed,
                       f"Status: {resp.status_code}, RFQ ID: {data.get('rfq', {}).get('id')}, RFQ Number: {data.get('rfq', {}).get('rfqNumber')}")
    except Exception as e:
        return log_test("Get RFQ by ID (GET /api/rfqs/{id})", False, f"Error: {str(e)}")

def test_get_rfq_not_found():
    """Test 14: Get non-existent RFQ - expect 404"""
    try:
        resp = requests.get(f"{BASE_URL}/rfqs/does-not-exist", cookies=session_cookies, timeout=10)
        data = resp.json()
        
        passed = resp.status_code == 404 and "error" in data
        return log_test("Get RFQ - Not Found (GET /api/rfqs/does-not-exist)", passed,
                       f"Status: {resp.status_code}, Error: {data.get('error')}")
    except Exception as e:
        return log_test("Get RFQ - Not Found (GET /api/rfqs/does-not-exist)", False, f"Error: {str(e)}")

def test_rfq_number_sequencing():
    """Test 15: RFQ number sequencing - create two RFQs and verify incrementing"""
    try:
        # Create first RFQ
        payload1 = {
            "product": {"id": "SKU-02000", "name": "Casual Loafer", "slug": "casual-loafer"},
            "manufacturer": {"id": "sharma", "name": "Sharma Footwear", "location": "Delhi"},
            "quantity": 50,
            "requiredBy": "2026-09-01"
        }
        
        resp1 = requests.post(f"{BASE_URL}/rfqs", json=payload1, cookies=session_cookies, timeout=10)
        data1 = resp1.json()
        
        if resp1.status_code != 201 or not data1.get("ok"):
            return log_test("RFQ Number Sequencing", False, f"First RFQ creation failed: {data1}")
        
        rfq_num1 = data1["rfq"]["rfqNumber"]
        
        # Create second RFQ immediately
        payload2 = {
            "product": {"id": "SKU-03000", "name": "Formal Oxford", "slug": "formal-oxford"},
            "manufacturer": {"id": "kumar", "name": "Kumar Footwear", "location": "Mumbai"},
            "quantity": 75,
            "requiredBy": "2026-09-15"
        }
        
        resp2 = requests.post(f"{BASE_URL}/rfqs", json=payload2, cookies=session_cookies, timeout=10)
        data2 = resp2.json()
        
        if resp2.status_code != 201 or not data2.get("ok"):
            return log_test("RFQ Number Sequencing", False, f"Second RFQ creation failed: {data2}")
        
        rfq_num2 = data2["rfq"]["rfqNumber"]
        
        # Extract sequence numbers (last 4 digits)
        seq1 = int(rfq_num1.split("-")[-1])
        seq2 = int(rfq_num2.split("-")[-1])
        
        # Verify second sequence is greater than first
        passed = seq2 > seq1
        
        return log_test("RFQ Number Sequencing", passed,
                       f"First: {rfq_num1} (seq: {seq1}), Second: {rfq_num2} (seq: {seq2}), Increment: {seq2 > seq1}")
    except Exception as e:
        return log_test("RFQ Number Sequencing", False, f"Error: {str(e)}")

def test_gst_verification_smoke():
    """Test 16: GST verification smoke test (existing endpoint)"""
    try:
        payload = {"gst": "29ABCDE1234F1Z5"}
        resp = requests.post(f"{BASE_URL}/onboarding/verify-gst", json=payload, timeout=10)
        data = resp.json()
        
        # Accept 200 (success), 503 (upstream unavailable), or 400 (validation)
        # Just ensure no 500 uncaught errors
        passed = resp.status_code in [200, 400, 503]
        
        return log_test("GST Verification Smoke Test (POST /api/onboarding/verify-gst)", passed,
                       f"Status: {resp.status_code}, OK: {data.get('ok')}")
    except Exception as e:
        return log_test("GST Verification Smoke Test (POST /api/onboarding/verify-gst)", False, f"Error: {str(e)}")

def run_all_tests():
    """Run all backend tests"""
    print("=" * 80)
    print("PROCUR B2B - RFQ BACKEND API TESTS")
    print("=" * 80)
    print(f"Base URL: {BASE_URL}")
    print(f"Test User: {TEST_USER['email']}")
    print("=" * 80)
    
    results = []
    
    # Smoke tests
    results.append(test_health_check())
    results.append(test_login())
    results.append(test_auth_me())
    
    # RFQ creation tests
    results.append(test_create_rfq_authenticated())
    results.append(test_create_rfq_unauthenticated())
    results.append(test_create_rfq_empty_body())
    results.append(test_create_rfq_missing_quantity())
    results.append(test_create_rfq_missing_required_by())
    results.append(test_create_rfq_zero_quantity())
    
    # RFQ listing and retrieval tests
    results.append(test_list_rfqs_authenticated())
    results.append(test_list_rfqs_unauthenticated())
    results.append(test_get_rfq_count())
    results.append(test_get_rfq_by_id())
    results.append(test_get_rfq_not_found())
    
    # RFQ number sequencing test
    results.append(test_rfq_number_sequencing())
    
    # Existing endpoint smoke test
    results.append(test_gst_verification_smoke())
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    passed = sum(results)
    total = len(results)
    print(f"Total Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {(passed/total)*100:.1f}%")
    print("=" * 80)
    
    return passed == total

if __name__ == "__main__":
    # Initialize global variables
    created_rfq_id = None
    created_rfq_number = None
    
    success = run_all_tests()
    sys.exit(0 if success else 1)
