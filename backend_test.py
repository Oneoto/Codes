#!/usr/bin/env python3
"""
Backend test for Invoice PDF v3 endpoint (GET /api/orders/{orderId}/invoice)
Tests the redesigned invoice generator with softer palette, fixed alignments, and embedded signature.
"""

import requests
import os
import hashlib
from uuid import uuid4

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"
SELLER_EMAIL = "seller@procur.in"
SELLER_PASSWORD = "Seller@2026"

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    if details:
        print(f"  {details}")

def login(email, password):
    """Login and return session with cookies"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password}, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                print(f"✅ Logged in as {email}")
                return session
        print(f"❌ Login failed for {email}: {resp.status_code} {resp.text[:200]}")
        return None
    except Exception as e:
        print(f"❌ Login exception for {email}: {e}")
        return None

def get_or_create_order(session):
    """Get existing order or create a new one for testing"""
    try:
        # Try to get existing orders
        resp = session.get(f"{API_BASE}/orders", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            orders = data.get('orders', [])
            if orders and len(orders) > 0:
                order_id = orders[0].get('id')
                order_number = orders[0].get('orderNumber')
                print(f"✅ Found existing order: {order_number} (ID: {order_id})")
                return order_id, order_number
        
        # No orders found, create a new one
        print("📝 No existing orders found, creating a new order...")
        
        # First, get a product to order
        products_resp = session.get(f"{API_BASE}/products", timeout=10)
        if products_resp.status_code != 200:
            print(f"❌ Failed to fetch products: {products_resp.status_code}")
            return None, None
        
        products = products_resp.json().get('products', [])
        if not products:
            print("❌ No products available in the system")
            return None, None
        
        # Use the first product with SKU DEMO1010 if available, otherwise first product
        product = None
        for p in products:
            if p.get('sku') == 'DEMO1010':
                product = p
                break
        if not product:
            product = products[0]
        
        # Create order payload
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street, Test Area",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [
                {
                    "sku": product.get('sku'),
                    "name": product.get('name'),
                    "mrp": product.get('mrp', 599),
                    "quantity": 5,  # Minimum order quantity
                    "image": product.get('images', [None])[0] if product.get('images') else None
                }
            ]
        }
        
        create_resp = session.post(f"{API_BASE}/orders", json=order_payload, timeout=10)
        if create_resp.status_code == 201:
            order_data = create_resp.json().get('order', {})
            order_id = order_data.get('id')
            order_number = order_data.get('orderNumber')
            print(f"✅ Created new order: {order_number} (ID: {order_id})")
            return order_id, order_number
        else:
            print(f"❌ Failed to create order: {create_resp.status_code} {create_resp.text[:200]}")
            return None, None
            
    except Exception as e:
        print(f"❌ Exception in get_or_create_order: {e}")
        return None, None

def main():
    print("=" * 80)
    print("INVOICE PDF v3 BACKEND TESTING")
    print("Testing GET /api/orders/{orderId}/invoice endpoint")
    print("=" * 80)
    
    test_results = []
    
    # ========== SETUP: Login as retailer ==========
    print("\n" + "=" * 80)
    print("SETUP: Login and get/create order")
    print("=" * 80)
    
    retailer_session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
    if not retailer_session:
        print("❌ CRITICAL: Cannot proceed without retailer login")
        return
    
    order_id, order_number = get_or_create_order(retailer_session)
    if not order_id:
        print("❌ CRITICAL: Cannot proceed without an order")
        return
    
    # ========== TEST A: Valid request with retailer cookies ==========
    print("\n" + "=" * 80)
    print("TEST A: GET /api/orders/{orderId}/invoice with valid cookies")
    print("=" * 80)
    
    try:
        invoice_url = f"{API_BASE}/orders/{order_id}/invoice"
        resp = retailer_session.get(invoice_url, timeout=30)
        
        print(f"Status Code: {resp.status_code}")
        print(f"Content-Type: {resp.headers.get('Content-Type', 'N/A')}")
        print(f"Content-Disposition: {resp.headers.get('Content-Disposition', 'N/A')}")
        print(f"Content-Length: {resp.headers.get('Content-Length', 'N/A')}")
        print(f"Body length (measured): {len(resp.content)} bytes")
        print(f"First 12 bytes (hex): {resp.content[:12].hex() if len(resp.content) >= 12 else 'N/A'}")
        print(f"First 12 bytes (repr): {repr(resp.content[:12])}")
        
        # Assertions
        checks = []
        checks.append(("HTTP 200", resp.status_code == 200))
        checks.append(("Content-Type contains 'application/pdf'", 
                      'application/pdf' in resp.headers.get('Content-Type', '')))
        checks.append(("Content-Disposition contains 'attachment; filename='", 
                      'attachment' in resp.headers.get('Content-Disposition', '') and 
                      'filename=' in resp.headers.get('Content-Disposition', '')))
        checks.append(("Filename contains order number", 
                      order_number in resp.headers.get('Content-Disposition', '')))
        checks.append(("Body starts with '%PDF-'", 
                      resp.content[:5] == b'%PDF-'))
        checks.append(("Body length > 50,000 bytes", 
                      len(resp.content) > 50000))
        
        all_passed = all(check[1] for check in checks)
        
        for check_name, check_result in checks:
            status = "✅" if check_result else "❌"
            print(f"  {status} {check_name}")
        
        test_results.append(("A. Valid request with cookies", all_passed))
        
        # Save PDF for determinism test (Test E)
        pdf_content_1 = resp.content
        pdf_md5_1 = hashlib.md5(pdf_content_1).hexdigest()
        
    except Exception as e:
        print(f"❌ Exception in Test A: {e}")
        test_results.append(("A. Valid request with cookies", False))
        pdf_content_1 = None
        pdf_md5_1 = None
    
    # ========== TEST B: No cookies (unauthenticated) ==========
    print("\n" + "=" * 80)
    print("TEST B: GET /api/orders/{orderId}/invoice WITHOUT cookies")
    print("=" * 80)
    
    try:
        no_auth_session = requests.Session()
        invoice_url = f"{API_BASE}/orders/{order_id}/invoice"
        resp = no_auth_session.get(invoice_url, timeout=10)
        
        print(f"Status Code: {resp.status_code}")
        print(f"Content-Type: {resp.headers.get('Content-Type', 'N/A')}")
        print(f"Body (first 200 chars): {resp.text[:200]}")
        
        # Should be 401 or 403, NOT 200
        passed = resp.status_code in [401, 403]
        
        if passed:
            print(f"  ✅ Correctly rejected with {resp.status_code}")
        else:
            print(f"  ❌ Expected 401/403, got {resp.status_code}")
        
        # MUST NOT stream PDF
        is_pdf = resp.content[:5] == b'%PDF-' if len(resp.content) >= 5 else False
        if is_pdf:
            print(f"  ❌ SECURITY ISSUE: PDF was streamed to unauthenticated user!")
            passed = False
        else:
            print(f"  ✅ PDF was NOT streamed (correct)")
        
        test_results.append(("B. No cookies (401/403)", passed))
        
    except Exception as e:
        print(f"❌ Exception in Test B: {e}")
        test_results.append(("B. No cookies (401/403)", False))
    
    # ========== TEST C: Invalid order ID (random UUID) ==========
    print("\n" + "=" * 80)
    print("TEST C: GET /api/orders/{invalidId}/invoice with valid cookies")
    print("=" * 80)
    
    try:
        invalid_id = str(uuid4())
        invoice_url = f"{API_BASE}/orders/{invalid_id}/invoice"
        resp = retailer_session.get(invoice_url, timeout=10)
        
        print(f"Invalid UUID: {invalid_id}")
        print(f"Status Code: {resp.status_code}")
        print(f"Content-Type: {resp.headers.get('Content-Type', 'N/A')}")
        print(f"Body: {resp.text[:200]}")
        
        # Should be 404 with JSON error
        passed = resp.status_code == 404
        
        if passed:
            print(f"  ✅ Correctly returned 404")
        else:
            print(f"  ❌ Expected 404, got {resp.status_code}")
        
        # Should be JSON, not crash with 500
        try:
            json_data = resp.json()
            if 'error' in json_data or 'ok' in json_data:
                print(f"  ✅ Returned JSON error body")
            else:
                print(f"  ⚠️  JSON body missing 'error' or 'ok' field")
        except Exception:
            print(f"  ❌ Response is not valid JSON")
            passed = False
        
        # MUST NOT crash with 500
        if resp.status_code == 500:
            print(f"  ❌ CRITICAL: Endpoint crashed with 500")
            passed = False
        
        test_results.append(("C. Invalid UUID (404)", passed))
        
    except Exception as e:
        print(f"❌ Exception in Test C: {e}")
        test_results.append(("C. Invalid UUID (404)", False))
    
    # ========== TEST D: Cross-tenant leak check ==========
    print("\n" + "=" * 80)
    print("TEST D: Cross-tenant leak check (seller trying to access retailer's order)")
    print("=" * 80)
    
    try:
        # Login as seller/manufacturer
        seller_session = login(SELLER_EMAIL, SELLER_PASSWORD)
        
        if not seller_session:
            print("⚠️  SKIP: Cannot login as seller, skipping cross-tenant test")
            test_results.append(("D. Cross-tenant leak (403/404)", None))
        else:
            # Try to access retailer's order invoice
            invoice_url = f"{API_BASE}/orders/{order_id}/invoice"
            resp = seller_session.get(invoice_url, timeout=10)
            
            print(f"Seller trying to access retailer order: {order_id}")
            print(f"Status Code: {resp.status_code}")
            print(f"Content-Type: {resp.headers.get('Content-Type', 'N/A')}")
            print(f"Body (first 200 chars): {resp.text[:200]}")
            
            # Should be 403 or 404, NOT 200
            passed = resp.status_code in [403, 404]
            
            if passed:
                print(f"  ✅ Correctly rejected with {resp.status_code}")
            else:
                print(f"  ❌ Expected 403/404, got {resp.status_code}")
            
            # MUST NOT leak the PDF
            is_pdf = resp.content[:5] == b'%PDF-' if len(resp.content) >= 5 else False
            if is_pdf:
                print(f"  ❌ SECURITY ISSUE: PDF was leaked to different tenant!")
                passed = False
            else:
                print(f"  ✅ PDF was NOT leaked (correct)")
            
            test_results.append(("D. Cross-tenant leak (403/404)", passed))
        
    except Exception as e:
        print(f"❌ Exception in Test D: {e}")
        test_results.append(("D. Cross-tenant leak (403/404)", False))
    
    # ========== TEST E: Determinism check (same PDF twice) ==========
    print("\n" + "=" * 80)
    print("TEST E: Determinism check (download PDF twice, compare byte-for-byte)")
    print("=" * 80)
    
    try:
        if pdf_content_1 is None:
            print("⚠️  SKIP: Test A failed, cannot perform determinism check")
            test_results.append(("E. Determinism (byte-identical)", None))
        else:
            # Download the same PDF again
            invoice_url = f"{API_BASE}/orders/{order_id}/invoice"
            resp = retailer_session.get(invoice_url, timeout=30)
            
            if resp.status_code != 200:
                print(f"❌ Second download failed with status {resp.status_code}")
                test_results.append(("E. Determinism (byte-identical)", False))
            else:
                pdf_content_2 = resp.content
                pdf_md5_2 = hashlib.md5(pdf_content_2).hexdigest()
                
                print(f"First download:  {len(pdf_content_1)} bytes, MD5: {pdf_md5_1}")
                print(f"Second download: {len(pdf_content_2)} bytes, MD5: {pdf_md5_2}")
                
                # Compare byte-for-byte
                passed = pdf_content_1 == pdf_content_2
                
                if passed:
                    print(f"  ✅ PDFs are byte-identical (deterministic)")
                else:
                    print(f"  ❌ PDFs differ (non-deterministic)")
                    # Show where they differ
                    for i in range(min(len(pdf_content_1), len(pdf_content_2))):
                        if pdf_content_1[i] != pdf_content_2[i]:
                            print(f"  First difference at byte {i}: {pdf_content_1[i]:02x} vs {pdf_content_2[i]:02x}")
                            break
                
                test_results.append(("E. Determinism (byte-identical)", passed))
        
    except Exception as e:
        print(f"❌ Exception in Test E: {e}")
        test_results.append(("E. Determinism (byte-identical)", False))
    
    # ========== SUMMARY ==========
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    passed_count = sum(1 for _, result in test_results if result is True)
    failed_count = sum(1 for _, result in test_results if result is False)
    skipped_count = sum(1 for _, result in test_results if result is None)
    total_count = len(test_results)
    
    for test_name, result in test_results:
        if result is True:
            print(f"✅ {test_name}")
        elif result is False:
            print(f"❌ {test_name}")
        else:
            print(f"⚠️  {test_name} (SKIPPED)")
    
    print(f"\nTotal: {total_count} tests")
    print(f"Passed: {passed_count}")
    print(f"Failed: {failed_count}")
    print(f"Skipped: {skipped_count}")
    
    if failed_count == 0 and passed_count > 0:
        print("\n🎉 ALL TESTS PASSED!")
        return 0
    else:
        print(f"\n⚠️  {failed_count} test(s) failed")
        return 1

if __name__ == "__main__":
    exit(main())
