#!/usr/bin/env python3
"""
Backend test for Promo Code Redemption at Checkout
Tests POST /api/promo/validate and POST /api/orders with promoCode
"""

import requests
import json
import os
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"

# Global session objects
retailer_session = requests.Session()
admin_session = requests.Session()

# Store created promo IDs for cleanup
created_promo_ids = []

def print_test(msg):
    print(f"\n{'='*80}")
    print(f"TEST: {msg}")
    print('='*80)

def print_result(success, msg):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {msg}")

def login_retailer():
    """Login as retailer and store session cookies"""
    print_test("Login as Retailer")
    try:
        resp = retailer_session.post(f"{API_BASE}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if resp.status_code == 200 and resp.json().get('ok'):
            print_result(True, f"Retailer logged in: {RETAILER_EMAIL}")
            return True
        else:
            print_result(False, f"Retailer login failed: {resp.status_code} {resp.text}")
            return False
    except Exception as e:
        print_result(False, f"Retailer login error: {str(e)}")
        return False

def login_admin():
    """Login as admin and store session cookies"""
    print_test("Login as Admin")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/auth/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        if resp.status_code == 200 and resp.json().get('ok'):
            print_result(True, f"Admin logged in: {ADMIN_USERNAME}")
            return True
        else:
            print_result(False, f"Admin login failed: {resp.status_code} {resp.text}")
            return False
    except Exception as e:
        print_result(False, f"Admin login error: {str(e)}")
        return False

def create_test_promos():
    """Create 4 test promo codes as admin"""
    print_test("SETUP: Create Test Promo Codes")
    
    promos = [
        {"code": "FLAT10", "kind": "flat", "value": 100, "minOrder": 500, "active": True, "description": "Flat ₹100 off on orders ≥ ₹500"},
        {"code": "PCT10", "kind": "percent", "value": 10, "minOrder": 0, "maxDiscount": 150, "active": True, "description": "10% off (max ₹150)"},
        {"code": "ONEUSE", "kind": "flat", "value": 50, "usageLimit": 1, "active": True, "description": "One-time use ₹50 off"},
        {"code": "INACT", "kind": "flat", "value": 20, "active": False, "description": "Inactive promo"}
    ]
    
    for promo in promos:
        try:
            resp = admin_session.post(f"{API_BASE}/admin/marketing/promos", json=promo)
            if resp.status_code == 201 and resp.json().get('ok'):
                promo_id = resp.json()['promo']['id']
                created_promo_ids.append(promo_id)
                print_result(True, f"Created promo: {promo['code']} (ID: {promo_id})")
            else:
                # Promo might already exist, try to continue
                print_result(False, f"Failed to create {promo['code']}: {resp.status_code} {resp.text[:200]}")
        except Exception as e:
            print_result(False, f"Error creating {promo['code']}: {str(e)}")
    
    return len(created_promo_ids) > 0

def get_real_product():
    """Get a real product SKU from the catalog"""
    print_test("Get Real Product from Catalog")
    try:
        resp = retailer_session.get(f"{API_BASE}/products")
        if resp.status_code == 200:
            products = resp.json().get('products', [])
            if products:
                product = products[0]
                print_result(True, f"Found product: {product['name']} (SKU: {product['sku']}, MRP: ₹{product['mrp']})")
                return product
            else:
                print_result(False, "No products found in catalog")
                return None
        else:
            print_result(False, f"Failed to get products: {resp.status_code}")
            return None
    except Exception as e:
        print_result(False, f"Error getting products: {str(e)}")
        return None

def test_promo_validate():
    """Test A) Preview endpoint /api/promo/validate"""
    print_test("A) PROMO VALIDATE ENDPOINT TESTS")
    
    results = []
    
    # Test 1: FLAT10 with subtotal ≥ minOrder
    print("\n--- Test 1: FLAT10 with subtotal ≥ 500 ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/promo/validate", json={
            "code": "FLAT10",
            "items": [{"sku": "X", "mrp": 200, "quantity": 5}]  # subtotal = 1000
        })
        data = resp.json()
        if resp.status_code == 200 and data.get('ok') and data.get('discount') == 100:
            print_result(True, f"FLAT10 validated: discount=₹{data['discount']} (subtotal ₹1000 ≥ minOrder ₹500)")
            results.append(True)
        else:
            print_result(False, f"FLAT10 validation failed: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"FLAT10 test error: {str(e)}")
        results.append(False)
    
    # Test 2: PCT10 with subtotal 1000 (10% = 100, cap not hit)
    print("\n--- Test 2: PCT10 with subtotal 1000 ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/promo/validate", json={
            "code": "PCT10",
            "items": [{"sku": "X", "mrp": 200, "quantity": 5}]  # subtotal = 1000
        })
        data = resp.json()
        if resp.status_code == 200 and data.get('ok') and data.get('discount') == 100:
            print_result(True, f"PCT10 validated: discount=₹{data['discount']} (10% of ₹1000, cap ₹150 not hit)")
            results.append(True)
        else:
            print_result(False, f"PCT10 validation failed: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"PCT10 test error: {str(e)}")
        results.append(False)
    
    # Test 3: PCT10 with subtotal 2000 (10% = 200, capped at 150)
    print("\n--- Test 3: PCT10 with subtotal 2000 (cap enforced) ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/promo/validate", json={
            "code": "PCT10",
            "items": [{"sku": "X", "mrp": 400, "quantity": 5}]  # subtotal = 2000
        })
        data = resp.json()
        if resp.status_code == 200 and data.get('ok') and data.get('discount') == 150:
            print_result(True, f"PCT10 validated with cap: discount=₹{data['discount']} (10% of ₹2000 = ₹200, capped at ₹150)")
            results.append(True)
        else:
            print_result(False, f"PCT10 cap test failed: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"PCT10 cap test error: {str(e)}")
        results.append(False)
    
    # Test 4: FLAT10 with subtotal < minOrder
    print("\n--- Test 4: FLAT10 with subtotal < 500 (INELIGIBLE) ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/promo/validate", json={
            "code": "FLAT10",
            "items": [{"sku": "X", "mrp": 50, "quantity": 5}]  # subtotal = 250
        })
        data = resp.json()
        if resp.status_code == 400 and data.get('code') == 'INELIGIBLE':
            print_result(True, f"FLAT10 correctly rejected: {data.get('error')}")
            results.append(True)
        else:
            print_result(False, f"FLAT10 should be INELIGIBLE: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"FLAT10 ineligible test error: {str(e)}")
        results.append(False)
    
    # Test 5: INACT (inactive promo)
    print("\n--- Test 5: INACT (inactive promo) ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/promo/validate", json={
            "code": "INACT",
            "items": [{"sku": "X", "mrp": 200, "quantity": 5}]
        })
        data = resp.json()
        if resp.status_code == 400 and data.get('code') == 'INELIGIBLE':
            print_result(True, f"INACT correctly rejected: {data.get('error')}")
            results.append(True)
        else:
            print_result(False, f"INACT should be INELIGIBLE: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"INACT test error: {str(e)}")
        results.append(False)
    
    # Test 6: NOPE (nonexistent promo)
    print("\n--- Test 6: NOPE (nonexistent promo) ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/promo/validate", json={
            "code": "NOPE",
            "items": [{"sku": "X", "mrp": 200, "quantity": 5}]
        })
        data = resp.json()
        if resp.status_code == 404 and data.get('code') == 'NOT_FOUND':
            print_result(True, f"NOPE correctly returned 404: {data.get('error')}")
            results.append(True)
        else:
            print_result(False, f"NOPE should be NOT_FOUND: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"NOPE test error: {str(e)}")
        results.append(False)
    
    # Test 7: Unauthenticated request
    print("\n--- Test 7: Unauthenticated request ---")
    try:
        unauth_session = requests.Session()
        resp = unauth_session.post(f"{API_BASE}/promo/validate", json={
            "code": "FLAT10",
            "items": [{"sku": "X", "mrp": 200, "quantity": 5}]
        })
        if resp.status_code == 401:
            print_result(True, f"Unauthenticated request correctly rejected: 401")
            results.append(True)
        else:
            print_result(False, f"Should return 401 for unauth: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_result(False, f"Unauth test error: {str(e)}")
        results.append(False)
    
    return all(results)

def test_order_flow(product):
    """Test B) Order flow with real product data"""
    print_test("B) ORDER FLOW WITH PROMO CODES")
    
    if not product:
        print_result(False, "No product available for order tests")
        return False
    
    results = []
    order_ids = []
    
    # Test 8: Place order with FLAT10
    print("\n--- Test 8: Place order with FLAT10 ---")
    try:
        # Calculate expected values
        quantity = 5  # minimum order quantity
        subtotal = product['mrp'] * quantity
        
        # Only test if subtotal meets minOrder requirement
        if subtotal >= 500:
            resp = retailer_session.post(f"{API_BASE}/orders", json={
                "paymentMethod": "cod",
                "promoCode": "FLAT10",
                "address": {
                    "fullName": "Test Retailer",
                    "email": RETAILER_EMAIL,
                    "mobile": "9999999999",
                    "address": "123 Test Street",
                    "city": "Mumbai",
                    "state": "Maharashtra",
                    "pincode": "400001",
                    "country": "India"
                },
                "items": [{
                    "sku": product['sku'],
                    "name": product['name'],
                    "mrp": product['mrp'],
                    "quantity": quantity,
                    "image": product.get('image')
                }]
            })
            data = resp.json()
            if resp.status_code == 201 and data.get('ok'):
                order = data['order']
                order_ids.append(order['id'])
                promo = order.get('promo', {})
                discount = order['totals'].get('discount', 0)
                
                if promo and promo.get('code') == 'FLAT10' and discount == 100:
                    print_result(True, f"Order placed with FLAT10: {order['orderNumber']}, discount=₹{discount}")
                    results.append(True)
                else:
                    print_result(False, f"FLAT10 not applied correctly: promo={promo}, discount={discount}")
                    results.append(False)
            else:
                print_result(False, f"Order creation failed: {resp.status_code} {data}")
                results.append(False)
        else:
            print_result(False, f"Product subtotal (₹{subtotal}) < minOrder (₹500), skipping FLAT10 test")
            results.append(False)
    except Exception as e:
        print_result(False, f"FLAT10 order error: {str(e)}")
        results.append(False)
    
    # Test 9: Place order with BADCODE
    print("\n--- Test 9: Place order with BADCODE (invalid promo) ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/orders", json={
            "paymentMethod": "cod",
            "promoCode": "BADCODE",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": product['sku'],
                "name": product['name'],
                "mrp": product['mrp'],
                "quantity": 5,
                "image": product.get('image')
            }]
        })
        data = resp.json()
        if resp.status_code == 400 and data.get('code') == 'NOT_FOUND':
            print_result(True, f"BADCODE correctly rejected: {data.get('error')}")
            results.append(True)
        else:
            print_result(False, f"BADCODE should return 400 NOT_FOUND: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"BADCODE order error: {str(e)}")
        results.append(False)
    
    # Test 10: Place order with PCT10
    print("\n--- Test 10: Place order with PCT10 ---")
    try:
        quantity = 5
        subtotal = product['mrp'] * quantity
        expected_discount = min(round(subtotal * 0.10), 150)
        
        resp = retailer_session.post(f"{API_BASE}/orders", json={
            "paymentMethod": "cod",
            "promoCode": "PCT10",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": product['sku'],
                "name": product['name'],
                "mrp": product['mrp'],
                "quantity": quantity,
                "image": product.get('image')
            }]
        })
        data = resp.json()
        if resp.status_code == 201 and data.get('ok'):
            order = data['order']
            order_ids.append(order['id'])
            discount = order['totals'].get('discount', 0)
            
            if order.get('promo', {}).get('code') == 'PCT10':
                print_result(True, f"Order placed with PCT10: {order['orderNumber']}, discount=₹{discount} (expected ~₹{expected_discount})")
                results.append(True)
            else:
                print_result(False, f"PCT10 not applied: {order.get('promo')}")
                results.append(False)
        else:
            print_result(False, f"PCT10 order failed: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"PCT10 order error: {str(e)}")
        results.append(False)
    
    # Test 11: Race / usage limit test with ONEUSE
    print("\n--- Test 11: Usage limit test with ONEUSE ---")
    try:
        # First order with ONEUSE
        resp1 = retailer_session.post(f"{API_BASE}/orders", json={
            "paymentMethod": "cod",
            "promoCode": "ONEUSE",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": product['sku'],
                "name": product['name'],
                "mrp": product['mrp'],
                "quantity": 5,
                "image": product.get('image')
            }]
        })
        data1 = resp1.json()
        
        if resp1.status_code == 201 and data1.get('ok'):
            order1 = data1['order']
            order_ids.append(order1['id'])
            promo1 = order1.get('promo')
            discount1 = order1['totals'].get('discount', 0)
            
            if promo1 and promo1.get('code') == 'ONEUSE' and discount1 == 50:
                print_result(True, f"First ONEUSE order succeeded: {order1['orderNumber']}, discount=₹{discount1}")
                
                # Second order with ONEUSE (should fail or rollback)
                resp2 = retailer_session.post(f"{API_BASE}/orders", json={
                    "paymentMethod": "cod",
                    "promoCode": "ONEUSE",
                    "address": {
                        "fullName": "Test Retailer",
                        "email": RETAILER_EMAIL,
                        "mobile": "9999999999",
                        "address": "123 Test Street",
                        "city": "Mumbai",
                        "state": "Maharashtra",
                        "pincode": "400001",
                        "country": "India"
                    },
                    "items": [{
                        "sku": product['sku'],
                        "name": product['name'],
                        "mrp": product['mrp'],
                        "quantity": 5,
                        "image": product.get('image')
                    }]
                })
                data2 = resp2.json()
                
                if resp2.status_code == 400 and data2.get('code') == 'INELIGIBLE':
                    print_result(True, f"Second ONEUSE order correctly rejected: 400 INELIGIBLE - {data2.get('error')}")
                    results.append(True)
                elif resp2.status_code == 201 and data2.get('ok'):
                    order2 = data2['order']
                    order_ids.append(order2['id'])
                    promo2 = order2.get('promo')
                    discount2 = order2['totals'].get('discount', 0)
                    
                    if promo2 is None and discount2 == 0:
                        print_result(True, f"Second ONEUSE order succeeded with rollback: promo=null, discount=₹0 (fallback behavior)")
                        results.append(True)
                    else:
                        print_result(False, f"Second ONEUSE order unexpected state: promo={promo2}, discount={discount2}")
                        results.append(False)
                else:
                    print_result(False, f"Second ONEUSE order unexpected response: {resp2.status_code} {data2}")
                    results.append(False)
            else:
                print_result(False, f"First ONEUSE order failed: promo={promo1}, discount={discount1}")
                results.append(False)
        else:
            print_result(False, f"First ONEUSE order failed: {resp1.status_code} {data1}")
            results.append(False)
    except Exception as e:
        print_result(False, f"ONEUSE race test error: {str(e)}")
        results.append(False)
    
    # Test 12: Verify orders via GET /api/orders
    print("\n--- Test 12: Verify orders via GET /api/orders ---")
    try:
        resp = retailer_session.get(f"{API_BASE}/orders")
        if resp.status_code == 200:
            orders = resp.json().get('orders', [])
            found_orders = [o for o in orders if o['id'] in order_ids]
            
            if len(found_orders) >= 2:  # At least FLAT10 and PCT10 orders
                has_promo_snapshot = all(o.get('promo') is not None for o in found_orders[:2])
                if has_promo_snapshot:
                    print_result(True, f"Orders retrieved with promo snapshots: {len(found_orders)} orders found")
                    results.append(True)
                else:
                    print_result(False, f"Some orders missing promo snapshot")
                    results.append(False)
            else:
                print_result(False, f"Expected at least 2 orders, found {len(found_orders)}")
                results.append(False)
        else:
            print_result(False, f"Failed to get orders: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_result(False, f"Get orders error: {str(e)}")
        results.append(False)
    
    # Test 13: Verify usedCount incremented
    print("\n--- Test 13: Verify usedCount in admin promo list ---")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/marketing/promos")
        if resp.status_code == 200:
            promos = resp.json().get('promos', [])
            flat10 = next((p for p in promos if p['code'] == 'FLAT10'), None)
            pct10 = next((p for p in promos if p['code'] == 'PCT10'), None)
            oneuse = next((p for p in promos if p['code'] == 'ONEUSE'), None)
            
            checks = []
            if flat10:
                checks.append(flat10['usedCount'] >= 1)
                print(f"  FLAT10 usedCount: {flat10['usedCount']}")
            if pct10:
                checks.append(pct10['usedCount'] >= 1)
                print(f"  PCT10 usedCount: {pct10['usedCount']}")
            if oneuse:
                checks.append(oneuse['usedCount'] == 1)
                print(f"  ONEUSE usedCount: {oneuse['usedCount']} (should be 1)")
            
            if all(checks):
                print_result(True, "All promo usedCounts correctly incremented")
                results.append(True)
            else:
                print_result(False, "Some usedCounts not incremented correctly")
                results.append(False)
        else:
            print_result(False, f"Failed to get promos: {resp.status_code}")
            results.append(False)
    except Exception as e:
        print_result(False, f"UsedCount verification error: {str(e)}")
        results.append(False)
    
    return all(results)

def test_regression():
    """Test C) Regression tests"""
    print_test("C) REGRESSION TESTS")
    
    results = []
    
    # Get a product for testing
    product = get_real_product()
    if not product:
        print_result(False, "No product available for regression tests")
        return False
    
    # Test 14: Order without promoCode
    print("\n--- Test 14: Order without promoCode ---")
    try:
        resp = retailer_session.post(f"{API_BASE}/orders", json={
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test Street",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": product['sku'],
                "name": product['name'],
                "mrp": product['mrp'],
                "quantity": 5,
                "image": product.get('image')
            }]
        })
        data = resp.json()
        if resp.status_code == 201 and data.get('ok'):
            order = data['order']
            promo = order.get('promo')
            discount = order['totals'].get('discount', 0)
            
            if promo is None and discount == 0:
                print_result(True, f"Order without promo succeeded: {order['orderNumber']}, promo=null, discount=₹0")
                results.append(True)
            else:
                print_result(False, f"Order should have no promo: promo={promo}, discount={discount}")
                results.append(False)
        else:
            print_result(False, f"Order without promo failed: {resp.status_code} {data}")
            results.append(False)
    except Exception as e:
        print_result(False, f"No promo order error: {str(e)}")
        results.append(False)
    
    # Test 15: Existing endpoints still work
    print("\n--- Test 15: Existing endpoints (GET /api/orders, /api/products) ---")
    try:
        resp1 = retailer_session.get(f"{API_BASE}/orders")
        resp2 = retailer_session.get(f"{API_BASE}/products")
        
        if resp1.status_code == 200 and resp2.status_code == 200:
            print_result(True, "Existing endpoints still working: GET /api/orders (200), GET /api/products (200)")
            results.append(True)
        else:
            print_result(False, f"Existing endpoints failed: orders={resp1.status_code}, products={resp2.status_code}")
            results.append(False)
    except Exception as e:
        print_result(False, f"Regression test error: {str(e)}")
        results.append(False)
    
    return all(results)

def cleanup_test_promos():
    """Delete the 4 test promo codes"""
    print_test("CLEANUP: Delete Test Promo Codes")
    
    for promo_id in created_promo_ids:
        try:
            resp = admin_session.delete(f"{API_BASE}/admin/marketing/promos/{promo_id}")
            if resp.status_code == 200 and resp.json().get('ok'):
                print_result(True, f"Deleted promo ID: {promo_id}")
            else:
                print_result(False, f"Failed to delete promo {promo_id}: {resp.status_code}")
        except Exception as e:
            print_result(False, f"Error deleting promo {promo_id}: {str(e)}")

def main():
    print("\n" + "="*80)
    print("PROMO CODE REDEMPTION BACKEND TEST")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print(f"Timestamp: {datetime.now().isoformat()}")
    
    # Login
    if not login_retailer():
        print("\n❌ FATAL: Retailer login failed. Aborting tests.")
        return
    
    if not login_admin():
        print("\n❌ FATAL: Admin login failed. Aborting tests.")
        return
    
    # Setup: Create test promos
    if not create_test_promos():
        print("\n⚠️  WARNING: Failed to create some test promos. Continuing with existing promos...")
    
    # Get a real product
    product = get_real_product()
    if not product:
        print("\n❌ FATAL: No products available. Cannot test order flow.")
        cleanup_test_promos()
        return
    
    # Run tests
    test_a_passed = test_promo_validate()
    test_b_passed = test_order_flow(product)
    test_c_passed = test_regression()
    
    # Cleanup
    cleanup_test_promos()
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    print(f"A) Promo Validate Endpoint: {'✅ PASS' if test_a_passed else '❌ FAIL'}")
    print(f"B) Order Flow with Promos: {'✅ PASS' if test_b_passed else '❌ FAIL'}")
    print(f"C) Regression Tests: {'✅ PASS' if test_c_passed else '❌ FAIL'}")
    print("="*80)
    
    if test_a_passed and test_b_passed and test_c_passed:
        print("\n✅ ALL TESTS PASSED")
        return 0
    else:
        print("\n❌ SOME TESTS FAILED")
        return 1

if __name__ == "__main__":
    exit(main())
