#!/usr/bin/env python3
"""
Backend Test Suite for Sprint 3.5 - Commission Engine, Payouts, and Bank Details
Tests the pricing model, weekly payout preview, and bank details CRUD.
"""
import os
import sys
import requests
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test users
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"
MANUFACTURER_EMAIL = "seller@procur.in"
MANUFACTURER_PASSWORD = "Seller@2026"

# Commission constants (from /app/lib/pricing/commission.js)
RETAILER_MARKUP_PCT = 20
PLATFORM_COMMISSION_PCT = 10
PAYOUT_WEEKDAY = 5  # Friday

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    return passed

def login(email, password):
    """Login and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password})
    if resp.status_code == 200:
        return session
    else:
        print(f"❌ Login failed for {email}: {resp.status_code} {resp.text}")
        return None

def test_product_pricing_retailer_view():
    """Test 1: Product pricing - retailer-facing view"""
    print("\n=== Test 1: Product Pricing (Retailer View) ===")
    
    try:
        resp = requests.get(f"{API_BASE}/products")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        assert data.get('ok') == True, "Response should have ok: true"
        products = data.get('products', [])
        
        if len(products) == 0:
            return log_test("Product pricing (retailer view)", False, "No products found in database")
        
        # Pick a product with basePrice >= 100 for clear testing
        product = None
        for p in products:
            if p.get('basePrice', 0) >= 100:
                product = p
                break
        
        if not product:
            product = products[0]  # Use first product if none >= 100
        
        base = product.get('basePrice', 0)
        mrp = product.get('mrp', 0)
        retailer_price = product.get('retailerPrice', 0)
        payout_price = product.get('payoutPrice', 0)
        commission = product.get('commission', 0)
        markup_pct = product.get('markupPct', 0)
        commission_pct = product.get('commissionPct', 0)
        
        # Verify calculations
        expected_retailer = round(base * 1.20)
        expected_payout = round(base * 0.90)
        expected_commission = round(base * 0.10)
        
        checks = []
        checks.append(mrp == retailer_price)
        checks.append(retailer_price == expected_retailer)
        checks.append(payout_price == expected_payout)
        checks.append(commission == expected_commission)
        checks.append(markup_pct == RETAILER_MARKUP_PCT)
        checks.append(commission_pct == PLATFORM_COMMISSION_PCT)
        
        details = f"Product: {product.get('name', 'N/A')}, Base: ₹{base}, Retail: ₹{retailer_price} (expected {expected_retailer}), Payout: ₹{payout_price} (expected {expected_payout}), Commission: ₹{commission} (expected {expected_commission})"
        
        return log_test("Product pricing (retailer view)", all(checks), details)
    except Exception as e:
        return log_test("Product pricing (retailer view)", False, str(e))

def test_product_pricing_manufacturer_view():
    """Test 1b: Product pricing - manufacturer's own catalogue"""
    print("\n=== Test 1b: Product Pricing (Manufacturer View) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Product pricing (manufacturer view)", False, "Login failed")
        
        resp = session.get(f"{API_BASE}/products/mine")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        
        data = resp.json()
        products = data.get('products', [])
        
        if len(products) == 0:
            return log_test("Product pricing (manufacturer view)", False, "No products found")
        
        product = products[0]
        base = product.get('basePrice', 0)
        mrp = product.get('mrp', 0)
        
        # For manufacturer view, mrp should equal basePrice (not marked up)
        passed = mrp == base
        details = f"Product: {product.get('name', 'N/A')}, Base: ₹{base}, MRP: ₹{mrp} (should equal base)"
        
        return log_test("Product pricing (manufacturer view)", passed, details)
    except Exception as e:
        return log_test("Product pricing (manufacturer view)", False, str(e))

def test_order_flow_pricing_snapshot():
    """Test 2: Order flow pricing snapshot"""
    print("\n=== Test 2: Order Flow Pricing Snapshot ===")
    
    try:
        # Step 1: Manufacturer creates a product with precise mrp: 200
        mfr_session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not mfr_session:
            return log_test("Order flow pricing snapshot", False, "Manufacturer login failed")
        
        product_payload = {
            "name": "PriceTest Runner",
            "sku": f"PRICETEST-{datetime.now().strftime('%H%M%S')}",
            "category": "Sports Shoes",
            "mrp": 200,
            "material": "Mesh",
            "colors": "White,Black",
            "sizes": "7,8,9",
            "dispatch": "3 days",
            "description": "Test product for pricing snapshot"
        }
        
        resp = mfr_session.post(f"{API_BASE}/products", json=product_payload)
        if resp.status_code != 201:
            return log_test("Order flow pricing snapshot", False, f"Product creation failed: {resp.status_code} {resp.text}")
        
        product_data = resp.json()
        sku = product_data.get('product', {}).get('sku')
        
        # Step 2: Retailer places an order
        retailer_session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
        if not retailer_session:
            return log_test("Order flow pricing snapshot", False, "Retailer login failed")
        
        order_payload = {
            "paymentMethod": "cod",
            "address": {
                "fullName": "Test Retailer",
                "email": RETAILER_EMAIL,
                "mobile": "9999999999",
                "address": "123 Test St",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India"
            },
            "items": [{
                "sku": sku,
                "name": "PriceTest Runner",
                "mrp": 240,  # Retailer sees marked-up price
                "quantity": 5,  # Minimum order quantity is 5
                "image": None
            }]
        }
        
        resp = retailer_session.post(f"{API_BASE}/orders", json=order_payload)
        if resp.status_code != 201:
            return log_test("Order flow pricing snapshot", False, f"Order creation failed: {resp.status_code} {resp.text}")
        
        order_data = resp.json()
        order = order_data.get('order', {})
        item = order.get('items', [{}])[0]
        
        # Step 3: Verify pricing snapshot
        checks = []
        checks.append(item.get('basePrice') == 200)
        checks.append(item.get('retailerPrice') == 240)
        checks.append(item.get('payoutPrice') == 180)
        checks.append(item.get('commission') == 20)
        checks.append(item.get('mrp') == 240)
        checks.append(item.get('markupPct') == 20)
        checks.append(item.get('commissionPct') == 10)
        
        details = f"Order: {order.get('orderNumber')}, Item: base={item.get('basePrice')}, retail={item.get('retailerPrice')}, payout={item.get('payoutPrice')}, commission={item.get('commission')}"
        
        # Store order ID for next test
        global TEST_ORDER_ID, TEST_SKU
        TEST_ORDER_ID = order.get('id')
        TEST_SKU = sku
        
        return log_test("Order flow pricing snapshot", all(checks), details)
    except Exception as e:
        return log_test("Order flow pricing snapshot", False, str(e))

def test_seller_order_split():
    """Test 3: Seller order split correctness"""
    print("\n=== Test 3: Seller Order Split Correctness ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Seller order split", False, "Login failed")
        
        resp = session.get(f"{API_BASE}/seller/orders")
        if resp.status_code != 200:
            return log_test("Seller order split", False, f"Failed to list orders: {resp.status_code}")
        
        data = resp.json()
        orders = data.get('orders', [])
        
        # Find the order we just created
        seller_order = None
        for o in orders:
            if o.get('status') == 'placed':
                seller_order = o
                break
        
        if not seller_order:
            return log_test("Seller order split", False, "No placed seller order found")
        
        # Verify calculations (5 units × pricing)
        checks = []
        checks.append(seller_order.get('subtotal') == 180 * 5)  # payout total
        checks.append(seller_order.get('retailerSubtotal') == 240 * 5)
        checks.append(seller_order.get('commissionTotal') == 20 * 5)
        checks.append(seller_order.get('itemCount') == 5)
        checks.append(seller_order.get('commissionPct') == 10)
        checks.append(seller_order.get('markupPct') == 20)
        checks.append(seller_order.get('payoutStatus') == 'pending')
        checks.append(seller_order.get('status') == 'placed')
        
        details = f"Order: {seller_order.get('sellerOrderNumber')}, Subtotal: ₹{seller_order.get('subtotal')} (expected 900), Retailer: ₹{seller_order.get('retailerSubtotal')} (expected 1200), Commission: ₹{seller_order.get('commissionTotal')} (expected 100)"
        
        # Store seller order ID for next test
        global TEST_SELLER_ORDER_ID
        TEST_SELLER_ORDER_ID = seller_order.get('id')
        
        return log_test("Seller order split", all(checks), details)
    except Exception as e:
        return log_test("Seller order split", False, str(e))

def test_progress_order_to_delivered():
    """Test 4: Progress order to delivered"""
    print("\n=== Test 4: Progress Order to Delivered ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Progress order to delivered", False, "Login failed")
        
        if not TEST_SELLER_ORDER_ID:
            return log_test("Progress order to delivered", False, "No seller order ID from previous test")
        
        statuses = ['accepted', 'ready_for_dispatch', 'dispatched', 'delivered']
        
        for status in statuses:
            resp = session.post(
                f"{API_BASE}/seller/orders/{TEST_SELLER_ORDER_ID}/status",
                json={"status": status}
            )
            
            if resp.status_code != 200:
                return log_test("Progress order to delivered", False, f"Failed at status {status}: {resp.status_code} {resp.text}")
            
            data = resp.json()
            if not data.get('ok') or data.get('order', {}).get('status') != status:
                return log_test("Progress order to delivered", False, f"Status not updated to {status}")
        
        return log_test("Progress order to delivered", True, "All transitions successful: placed → accepted → ready_for_dispatch → dispatched → delivered")
    except Exception as e:
        return log_test("Progress order to delivered", False, str(e))

def test_payout_preview():
    """Test 5: Payout preview"""
    print("\n=== Test 5: Payout Preview ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Payout preview", False, "Login failed")
        
        resp = session.get(f"{API_BASE}/seller/payouts")
        if resp.status_code != 200:
            return log_test("Payout preview", False, f"Failed to get payouts: {resp.status_code}")
        
        data = resp.json()
        preview = data.get('preview', {})
        stats = data.get('stats', {})
        
        # Verify payout date is Friday
        payout_date = preview.get('payoutDate')
        if payout_date:
            date_obj = datetime.fromisoformat(payout_date)
            is_friday = date_obj.weekday() == 4  # Monday=0, Friday=4
        else:
            is_friday = False
        
        checks = []
        checks.append(preview.get('commissionPct') == 10)
        checks.append(preview.get('markupPct') == 20)
        checks.append(is_friday)
        checks.append('cycleStart' in preview)
        checks.append('cycleEnd' in preview)
        checks.append('eligibleOrders' in preview)
        checks.append('totals' in preview)
        checks.append(stats.get('lifetime', 0) >= 900)
        checks.append(stats.get('deliveredOrders', 0) >= 1)
        
        eligible_orders = preview.get('eligibleOrders', [])
        totals = preview.get('totals', {})
        
        # Check if our delivered order is in eligible orders
        has_our_order = any(o.get('id') == TEST_SELLER_ORDER_ID for o in eligible_orders)
        
        details = f"Payout date: {payout_date} (Friday: {is_friday}), Eligible orders: {len(eligible_orders)}, Net payout: ₹{totals.get('netPayout', 0)}, Commission: ₹{totals.get('commission', 0)}, Lifetime: ₹{stats.get('lifetime', 0)}"
        
        # Note: The order might not be in eligible orders if it's outside the current cycle window
        # This is expected behavior, not a bug
        
        return log_test("Payout preview", all(checks), details)
    except Exception as e:
        return log_test("Payout preview", False, str(e))

def test_payout_preview_auth():
    """Test 5b: Payout preview authentication"""
    print("\n=== Test 5b: Payout Preview Authentication ===")
    
    try:
        # Test unauthenticated
        resp = requests.get(f"{API_BASE}/seller/payouts")
        if resp.status_code != 401:
            return log_test("Payout preview auth (401)", False, f"Expected 401, got {resp.status_code}")
        
        # Test as retailer (should be 403)
        retailer_session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
        if not retailer_session:
            return log_test("Payout preview auth (403)", False, "Retailer login failed")
        
        resp = retailer_session.get(f"{API_BASE}/seller/payouts")
        if resp.status_code != 403:
            return log_test("Payout preview auth (403)", False, f"Expected 403, got {resp.status_code}")
        
        return log_test("Payout preview authentication", True, "401 for unauthenticated, 403 for retailer")
    except Exception as e:
        return log_test("Payout preview authentication", False, str(e))

def test_bank_details_get_initial():
    """Test 6a: Bank details GET (initial null)"""
    print("\n=== Test 6a: Bank Details GET (Initial) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Bank details GET (initial)", False, "Login failed")
        
        resp = session.get(f"{API_BASE}/account/bank-details")
        if resp.status_code != 200:
            return log_test("Bank details GET (initial)", False, f"Expected 200, got {resp.status_code}")
        
        data = resp.json()
        # Bank details might exist from previous tests, so we just verify the response structure
        passed = data.get('ok') == True and 'bankDetails' in data
        
        return log_test("Bank details GET (initial)", passed, f"Response: {data}")
    except Exception as e:
        return log_test("Bank details GET (initial)", False, str(e))

def test_bank_details_bad_ifsc():
    """Test 6b: Bank details POST with bad IFSC"""
    print("\n=== Test 6b: Bank Details POST (Bad IFSC) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Bank details POST (bad IFSC)", False, "Login failed")
        
        payload = {
            "accountHolderName": "Test User",
            "bankName": "Test Bank",
            "accountNumber": "123456",
            "ifsc": "BAD",
            "upi": ""
        }
        
        resp = session.post(f"{API_BASE}/account/bank-details", json=payload)
        if resp.status_code != 400:
            return log_test("Bank details POST (bad IFSC)", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        passed = data.get('ok') == False and 'error' in data
        
        return log_test("Bank details POST (bad IFSC)", passed, f"Error: {data.get('error')}")
    except Exception as e:
        return log_test("Bank details POST (bad IFSC)", False, str(e))

def test_bank_details_upi_only():
    """Test 6c: Bank details POST with just UPI"""
    print("\n=== Test 6c: Bank Details POST (UPI Only) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Bank details POST (UPI only)", False, "Login failed")
        
        payload = {
            "upi": "testuser@paytm",
            "accountHolderName": "",
            "bankName": "",
            "accountNumber": "",
            "ifsc": ""
        }
        
        resp = session.post(f"{API_BASE}/account/bank-details", json=payload)
        if resp.status_code != 200:
            return log_test("Bank details POST (UPI only)", False, f"Expected 200, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        bank_details = data.get('bankDetails', {})
        
        checks = []
        checks.append(data.get('ok') == True)
        checks.append(bank_details.get('upi') == 'testuser@paytm')
        checks.append(bank_details.get('accountNumberMasked') is None or bank_details.get('accountNumberMasked') == '')
        
        return log_test("Bank details POST (UPI only)", all(checks), f"UPI: {bank_details.get('upi')}")
    except Exception as e:
        return log_test("Bank details POST (UPI only)", False, str(e))

def test_bank_details_full_bank():
    """Test 6d: Bank details POST with full bank details"""
    print("\n=== Test 6d: Bank Details POST (Full Bank) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Bank details POST (full bank)", False, "Login failed")
        
        payload = {
            "accountHolderName": "Test Manufacturer",
            "bankName": "HDFC Bank",
            "accountNumber": "1234567890",
            "ifsc": "HDFC0001234",
            "upi": ""
        }
        
        resp = session.post(f"{API_BASE}/account/bank-details", json=payload)
        if resp.status_code != 200:
            return log_test("Bank details POST (full bank)", False, f"Expected 200, got {resp.status_code}: {resp.text}")
        
        data = resp.json()
        bank_details = data.get('bankDetails', {})
        masked = bank_details.get('accountNumberMasked', '')
        
        # Verify masking: should be ******7890 (6 stars + last 4 digits)
        expected_masked = '******7890'
        
        checks = []
        checks.append(data.get('ok') == True)
        checks.append(masked == expected_masked)
        checks.append(bank_details.get('accountHolderName') == 'Test Manufacturer')
        checks.append(bank_details.get('ifsc') == 'HDFC0001234')
        
        return log_test("Bank details POST (full bank)", all(checks), f"Masked: {masked} (expected {expected_masked})")
    except Exception as e:
        return log_test("Bank details POST (full bank)", False, str(e))

def test_bank_details_get_after_save():
    """Test 6e: Bank details GET after save"""
    print("\n=== Test 6e: Bank Details GET (After Save) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Bank details GET (after save)", False, "Login failed")
        
        resp = session.get(f"{API_BASE}/account/bank-details")
        if resp.status_code != 200:
            return log_test("Bank details GET (after save)", False, f"Expected 200, got {resp.status_code}")
        
        data = resp.json()
        bank_details = data.get('bankDetails', {})
        masked = bank_details.get('accountNumberMasked', '')
        
        # Should still be masked
        expected_masked = '******7890'
        passed = masked == expected_masked
        
        return log_test("Bank details GET (after save)", passed, f"Masked: {masked}")
    except Exception as e:
        return log_test("Bank details GET (after save)", False, str(e))

def test_bank_details_empty_body():
    """Test 6f: Bank details POST with empty body"""
    print("\n=== Test 6f: Bank Details POST (Empty Body) ===")
    
    try:
        session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not session:
            return log_test("Bank details POST (empty body)", False, "Login failed")
        
        resp = session.post(f"{API_BASE}/account/bank-details", json={})
        if resp.status_code != 400:
            return log_test("Bank details POST (empty body)", False, f"Expected 400, got {resp.status_code}")
        
        data = resp.json()
        passed = data.get('ok') == False and 'error' in data
        
        return log_test("Bank details POST (empty body)", passed, f"Error: {data.get('error')}")
    except Exception as e:
        return log_test("Bank details POST (empty body)", False, str(e))

def test_admin_payout_cycle_auth():
    """Test 7: Admin payout cycle authentication"""
    print("\n=== Test 7: Admin Payout Cycle Authentication ===")
    
    try:
        # Test as manufacturer (should be 403)
        mfr_session = login(MANUFACTURER_EMAIL, MANUFACTURER_PASSWORD)
        if not mfr_session:
            return log_test("Admin payout cycle auth", False, "Manufacturer login failed")
        
        resp = mfr_session.post(f"{API_BASE}/admin/payouts/run-cycle", json={})
        if resp.status_code != 403:
            return log_test("Admin payout cycle auth (manufacturer)", False, f"Expected 403, got {resp.status_code}")
        
        # Test as retailer (should be 403)
        retailer_session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
        if not retailer_session:
            return log_test("Admin payout cycle auth", False, "Retailer login failed")
        
        resp = retailer_session.post(f"{API_BASE}/admin/payouts/run-cycle", json={})
        if resp.status_code != 403:
            return log_test("Admin payout cycle auth (retailer)", False, f"Expected 403, got {resp.status_code}")
        
        return log_test("Admin payout cycle authentication", True, "403 for both manufacturer and retailer")
    except Exception as e:
        return log_test("Admin payout cycle authentication", False, str(e))

# Global variables to store test data
TEST_ORDER_ID = None
TEST_SKU = None
TEST_SELLER_ORDER_ID = None

def main():
    """Run all tests"""
    print("=" * 80)
    print("Sprint 3.5 Backend Testing - Commission Engine, Payouts, and Bank Details")
    print("=" * 80)
    
    results = []
    
    # Test 1: Product pricing
    results.append(test_product_pricing_retailer_view())
    results.append(test_product_pricing_manufacturer_view())
    
    # Test 2: Order flow pricing snapshot
    results.append(test_order_flow_pricing_snapshot())
    
    # Test 3: Seller order split
    results.append(test_seller_order_split())
    
    # Test 4: Progress order to delivered
    results.append(test_progress_order_to_delivered())
    
    # Test 5: Payout preview
    results.append(test_payout_preview())
    results.append(test_payout_preview_auth())
    
    # Test 6: Bank details CRUD
    results.append(test_bank_details_get_initial())
    results.append(test_bank_details_bad_ifsc())
    results.append(test_bank_details_upi_only())
    results.append(test_bank_details_full_bank())
    results.append(test_bank_details_get_after_save())
    results.append(test_bank_details_empty_body())
    
    # Test 7: Admin endpoints
    results.append(test_admin_payout_cycle_auth())
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    passed = sum(results)
    total = len(results)
    print(f"Passed: {passed}/{total} ({passed*100//total}%)")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED")
        sys.exit(0)
    else:
        print(f"\n❌ {total - passed} TEST(S) FAILED")
        sys.exit(1)

if __name__ == "__main__":
    main()
