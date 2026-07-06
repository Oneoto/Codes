#!/usr/bin/env python3
"""
Backend API Tests for Procur B2B Onboarding
Tests all /api/onboarding endpoints with real HTTP requests
"""
import requests
import json
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv('/app/.env')

# Get base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

print(f"Testing against: {API_BASE}")
print("=" * 80)

# Track test results
test_results = {
    'passed': 0,
    'failed': 0,
    'tests': []
}

def log_test(name, passed, details):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    print(f"Details: {details}")
    test_results['tests'].append({'name': name, 'passed': passed, 'details': details})
    if passed:
        test_results['passed'] += 1
    else:
        test_results['failed'] += 1

# Test 1: GET /api - Health check
print("\n" + "=" * 80)
print("TEST 1: GET /api - Health check")
print("=" * 80)
try:
    response = requests.get(f"{API_BASE}", timeout=10)
    data = response.json()
    
    expected = {'ok': True, 'service': 'procur-b2b', 'status': 'live'}
    if response.status_code == 200 and data == expected:
        log_test("GET /api health check", True, f"Response: {data}")
    else:
        log_test("GET /api health check", False, f"Expected {expected}, got {data} with status {response.status_code}")
except Exception as e:
    log_test("GET /api health check", False, f"Exception: {str(e)}")

# Test 2: POST /api/onboarding - Create new onboarding
print("\n" + "=" * 80)
print("TEST 2: POST /api/onboarding - Create new onboarding")
print("=" * 80)
captured_id = None
try:
    payload = {
        'role': 'manufacturer',
        'info': {
            'businessName': 'Acme Shoes',
            'gst': '22AAAAA0000A1Z5',
            'email': 'a@b.com',
            'mobile': '9876543210'
        }
    }
    response = requests.post(f"{API_BASE}/onboarding", json=payload, timeout=10)
    data = response.json()
    
    if response.status_code == 200 and data.get('ok') and data.get('id') and data.get('saved'):
        captured_id = data['id']
        log_test("POST /api/onboarding (create)", True, f"Created with id: {captured_id}")
    else:
        log_test("POST /api/onboarding (create)", False, f"Response: {data} with status {response.status_code}")
except Exception as e:
    log_test("POST /api/onboarding (create)", False, f"Exception: {str(e)}")

# Test 3: POST /api/onboarding - Upsert with same id
print("\n" + "=" * 80)
print("TEST 3: POST /api/onboarding - Upsert with same id")
print("=" * 80)
if captured_id:
    try:
        payload = {
            'id': captured_id,
            'role': 'manufacturer',
            'profile': {
                'description': 'Test'
            }
        }
        response = requests.post(f"{API_BASE}/onboarding", json=payload, timeout=10)
        data = response.json()
        
        if response.status_code == 200 and data.get('ok') and data.get('id') == captured_id and data.get('saved'):
            log_test("POST /api/onboarding (upsert)", True, f"Upserted with same id: {captured_id}")
        else:
            log_test("POST /api/onboarding (upsert)", False, f"Expected id {captured_id}, got {data} with status {response.status_code}")
    except Exception as e:
        log_test("POST /api/onboarding (upsert)", False, f"Exception: {str(e)}")
else:
    log_test("POST /api/onboarding (upsert)", False, "Skipped - no captured_id from previous test")

# Test 4: GET /api/onboarding/{id} - Fetch saved document
print("\n" + "=" * 80)
print("TEST 4: GET /api/onboarding/{id} - Fetch saved document")
print("=" * 80)
if captured_id:
    try:
        response = requests.get(f"{API_BASE}/onboarding/{captured_id}", timeout=10)
        data = response.json()
        
        if response.status_code == 200 and data.get('ok') and data.get('doc'):
            doc = data['doc']
            # Verify fields
            has_id = doc.get('id') == captured_id
            has_role = doc.get('role') == 'manufacturer'
            has_info = 'info' in doc
            has_profile = 'profile' in doc and doc['profile'].get('description') == 'Test'
            has_created = 'createdAt' in doc
            has_updated = 'updatedAt' in doc
            
            if all([has_id, has_role, has_info, has_profile, has_created, has_updated]):
                log_test("GET /api/onboarding/{id}", True, f"Document retrieved with all fields. createdAt: {doc.get('createdAt')}, updatedAt: {doc.get('updatedAt')}")
            else:
                log_test("GET /api/onboarding/{id}", False, f"Missing fields. Doc: {doc}")
        else:
            log_test("GET /api/onboarding/{id}", False, f"Response: {data} with status {response.status_code}")
    except Exception as e:
        log_test("GET /api/onboarding/{id}", False, f"Exception: {str(e)}")
else:
    log_test("GET /api/onboarding/{id}", False, "Skipped - no captured_id from previous test")

# Test 5a: POST /api/onboarding/verify-gst - Valid GST
print("\n" + "=" * 80)
print("TEST 5a: POST /api/onboarding/verify-gst - Valid GST")
print("=" * 80)
try:
    payload = {'gst': '22AAAAA0000A1Z5'}
    response = requests.post(f"{API_BASE}/onboarding/verify-gst", json=payload, timeout=10)
    data = response.json()
    
    if response.status_code == 200 and data.get('ok'):
        has_business = 'businessName' in data
        has_address = 'address' in data
        has_state = 'state' in data
        has_city = 'city' in data
        
        if all([has_business, has_address, has_state, has_city]):
            log_test("POST /api/onboarding/verify-gst (valid)", True, f"GST verified: {data.get('businessName')}, {data.get('state')}")
        else:
            log_test("POST /api/onboarding/verify-gst (valid)", False, f"Missing fields in response: {data}")
    else:
        log_test("POST /api/onboarding/verify-gst (valid)", False, f"Response: {data} with status {response.status_code}")
except Exception as e:
    log_test("POST /api/onboarding/verify-gst (valid)", False, f"Exception: {str(e)}")

# Test 5b: POST /api/onboarding/verify-gst - Invalid GST
print("\n" + "=" * 80)
print("TEST 5b: POST /api/onboarding/verify-gst - Invalid GST")
print("=" * 80)
try:
    payload = {'gst': '12345'}
    response = requests.post(f"{API_BASE}/onboarding/verify-gst", json=payload, timeout=10)
    data = response.json()
    
    if response.status_code == 400 and not data.get('ok'):
        log_test("POST /api/onboarding/verify-gst (invalid)", True, f"Correctly rejected invalid GST: {data}")
    else:
        log_test("POST /api/onboarding/verify-gst (invalid)", False, f"Expected 400 with ok:false, got {data} with status {response.status_code}")
except Exception as e:
    log_test("POST /api/onboarding/verify-gst (invalid)", False, f"Exception: {str(e)}")

# Test 6: POST /api/onboarding/send-otp
print("\n" + "=" * 80)
print("TEST 6: POST /api/onboarding/send-otp")
print("=" * 80)
try:
    payload = {'mobile': '9876543210'}
    response = requests.post(f"{API_BASE}/onboarding/send-otp", json=payload, timeout=10)
    data = response.json()
    
    if response.status_code == 200 and data.get('ok') and data.get('sent'):
        log_test("POST /api/onboarding/send-otp", True, f"OTP sent (mocked): {data}")
    else:
        log_test("POST /api/onboarding/send-otp", False, f"Response: {data} with status {response.status_code}")
except Exception as e:
    log_test("POST /api/onboarding/send-otp", False, f"Exception: {str(e)}")

# Test 7a: POST /api/onboarding/verify-otp - Valid OTP
print("\n" + "=" * 80)
print("TEST 7a: POST /api/onboarding/verify-otp - Valid OTP")
print("=" * 80)
try:
    payload = {'otp': '123456'}
    response = requests.post(f"{API_BASE}/onboarding/verify-otp", json=payload, timeout=10)
    data = response.json()
    
    if response.status_code == 200 and data.get('ok') and data.get('verified'):
        log_test("POST /api/onboarding/verify-otp (valid)", True, f"OTP verified (mocked): {data}")
    else:
        log_test("POST /api/onboarding/verify-otp (valid)", False, f"Response: {data} with status {response.status_code}")
except Exception as e:
    log_test("POST /api/onboarding/verify-otp (valid)", False, f"Exception: {str(e)}")

# Test 7b: POST /api/onboarding/verify-otp - Invalid OTP
print("\n" + "=" * 80)
print("TEST 7b: POST /api/onboarding/verify-otp - Invalid OTP")
print("=" * 80)
try:
    payload = {'otp': '12345'}
    response = requests.post(f"{API_BASE}/onboarding/verify-otp", json=payload, timeout=10)
    data = response.json()
    
    if response.status_code == 400 and not data.get('ok'):
        log_test("POST /api/onboarding/verify-otp (invalid)", True, f"Correctly rejected invalid OTP: {data}")
    else:
        log_test("POST /api/onboarding/verify-otp (invalid)", False, f"Expected 400 with ok:false, got {data} with status {response.status_code}")
except Exception as e:
    log_test("POST /api/onboarding/verify-otp (invalid)", False, f"Exception: {str(e)}")

# Summary
print("\n" + "=" * 80)
print("TEST SUMMARY")
print("=" * 80)
print(f"Total Tests: {test_results['passed'] + test_results['failed']}")
print(f"Passed: {test_results['passed']}")
print(f"Failed: {test_results['failed']}")
print("=" * 80)

if test_results['failed'] > 0:
    print("\nFailed Tests:")
    for test in test_results['tests']:
        if not test['passed']:
            print(f"  - {test['name']}: {test['details']}")

exit(0 if test_results['failed'] == 0 else 1)
