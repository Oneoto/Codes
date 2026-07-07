#!/usr/bin/env python3
"""
RFQ Quantity Validation Retest
Tests only the 3 specific scenarios requested:
1. POST /api/rfqs WITHOUT quantity field -> 400 VALIDATION
2. POST /api/rfqs with quantity: 0 -> 400 VALIDATION
3. POST /api/rfqs with valid quantity: 100 -> 201 with rfqNumber
"""
import os
import requests
import json

BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
RETAILER_EMAIL = "retailer@test.com"
RETAILER_PASSWORD = "Test@1234"

def print_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def login():
    """Login and return session cookies"""
    print("=" * 60)
    print("LOGGING IN")
    print("=" * 60)
    
    try:
        resp = requests.post(
            f"{API_BASE}/auth/login",
            json={"email": RETAILER_EMAIL, "password": RETAILER_PASSWORD},
            timeout=10
        )
        
        if resp.status_code == 200:
            data = resp.json()
            print_test("Login", True, f"Logged in as {data.get('user', {}).get('email')}")
            return resp.cookies
        else:
            print_test("Login", False, f"Status {resp.status_code}: {resp.text}")
            return None
    except Exception as e:
        print_test("Login", False, f"Exception: {str(e)}")
        return None

def test_rfq_missing_quantity(cookies):
    """Test 1: POST /api/rfqs WITHOUT quantity field"""
    print("=" * 60)
    print("TEST 1: Create RFQ - Missing Quantity Field")
    print("=" * 60)
    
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
        "requiredBy": "2026-08-15",
        "notes": "Test without quantity field"
        # NOTE: quantity field is intentionally missing
    }
    
    try:
        resp = requests.post(
            f"{API_BASE}/rfqs",
            json=payload,
            cookies=cookies,
            timeout=10
        )
        
        data = resp.json()
        
        # Should return 400 with VALIDATION code
        if resp.status_code == 400 and data.get('code') == 'VALIDATION':
            error_msg = data.get('error', '')
            if 'quantity' in error_msg.lower():
                print_test("Missing Quantity Validation", True, 
                          f"Correctly rejected with 400 VALIDATION: {error_msg}")
                return True
            else:
                print_test("Missing Quantity Validation", False,
                          f"Got 400 VALIDATION but error doesn't mention quantity: {error_msg}")
                return False
        else:
            print_test("Missing Quantity Validation", False,
                      f"Expected 400 VALIDATION, got {resp.status_code}: {json.dumps(data, indent=2)}")
            return False
            
    except Exception as e:
        print_test("Missing Quantity Validation", False, f"Exception: {str(e)}")
        return False

def test_rfq_zero_quantity(cookies):
    """Test 2: POST /api/rfqs with quantity: 0"""
    print("=" * 60)
    print("TEST 2: Create RFQ - Zero Quantity")
    print("=" * 60)
    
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
        "quantity": 0,  # Invalid: zero quantity
        "requiredBy": "2026-08-15",
        "notes": "Test with zero quantity"
    }
    
    try:
        resp = requests.post(
            f"{API_BASE}/rfqs",
            json=payload,
            cookies=cookies,
            timeout=10
        )
        
        data = resp.json()
        
        # Should return 400 with VALIDATION code
        if resp.status_code == 400 and data.get('code') == 'VALIDATION':
            error_msg = data.get('error', '')
            if 'quantity' in error_msg.lower():
                print_test("Zero Quantity Validation", True,
                          f"Correctly rejected with 400 VALIDATION: {error_msg}")
                return True
            else:
                print_test("Zero Quantity Validation", False,
                          f"Got 400 VALIDATION but error doesn't mention quantity: {error_msg}")
                return False
        else:
            print_test("Zero Quantity Validation", False,
                      f"Expected 400 VALIDATION, got {resp.status_code}: {json.dumps(data, indent=2)}")
            return False
            
    except Exception as e:
        print_test("Zero Quantity Validation", False, f"Exception: {str(e)}")
        return False

def test_rfq_valid_quantity(cookies):
    """Test 3: POST /api/rfqs with valid quantity: 100"""
    print("=" * 60)
    print("TEST 3: Create RFQ - Valid Quantity (Happy Path)")
    print("=" * 60)
    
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
        "quantity": 100,  # Valid quantity
        "targetPrice": 240,
        "requiredBy": "2026-08-15",
        "notes": "Test with valid quantity",
        "variant": {"color": "White", "size": "UK 8"}
    }
    
    try:
        resp = requests.post(
            f"{API_BASE}/rfqs",
            json=payload,
            cookies=cookies,
            timeout=10
        )
        
        data = resp.json()
        
        # Should return 201 with rfqNumber matching pattern RFQ-\d{6}-\d{4}
        if resp.status_code == 201 and data.get('ok'):
            rfq = data.get('rfq', {})
            rfq_number = rfq.get('rfqNumber', '')
            
            # Validate rfqNumber format: RFQ-YYMMDD-####
            import re
            if re.match(r'^RFQ-\d{6}-\d{4}$', rfq_number):
                print_test("Valid Quantity Creation", True,
                          f"Successfully created RFQ with number: {rfq_number}, quantity: {rfq.get('quantity')}")
                return True
            else:
                print_test("Valid Quantity Creation", False,
                          f"Created but rfqNumber format invalid: {rfq_number}")
                return False
        else:
            print_test("Valid Quantity Creation", False,
                      f"Expected 201, got {resp.status_code}: {json.dumps(data, indent=2)}")
            return False
            
    except Exception as e:
        print_test("Valid Quantity Creation", False, f"Exception: {str(e)}")
        return False

def main():
    print("\n" + "=" * 60)
    print("RFQ QUANTITY VALIDATION RETEST")
    print("=" * 60)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print("=" * 60)
    print()
    
    # Login first
    cookies = login()
    if not cookies:
        print("\n❌ FATAL: Login failed. Cannot proceed with tests.")
        return
    
    # Run the 3 tests
    results = []
    results.append(("Missing Quantity Field", test_rfq_missing_quantity(cookies)))
    results.append(("Zero Quantity", test_rfq_zero_quantity(cookies)))
    results.append(("Valid Quantity (Happy Path)", test_rfq_valid_quantity(cookies)))
    
    # Summary
    print("=" * 60)
    print("SUMMARY")
    print("=" * 60)
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = "✅" if result else "❌"
        print(f"{status} {name}")
    
    print()
    print(f"Total: {passed}/{total} tests passed ({passed*100//total}%)")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED - Quantity validation fix verified!")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed - Review output above")
    
    print("=" * 60)

if __name__ == "__main__":
    main()
