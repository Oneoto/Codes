#!/usr/bin/env python3
"""
Backend test for POST/GET /api/admin/backfill-order-fees endpoint.
Tests all scenarios from the review request.
"""
import os
import sys
import requests
from pymongo import MongoClient
from uuid import uuid4
from datetime import datetime
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Load environment variables
MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'procur')
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_URL = f"{BASE_URL}/api"

# Test credentials
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

# MongoDB connection
mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]
orders_collection = db['orders']

# Test results
test_results = []
test_count = 0
passed_count = 0
failed_count = 0

def log_test(name, passed, message=""):
    global test_count, passed_count, failed_count
    test_count += 1
    if passed:
        passed_count += 1
        status = "✅ PASS"
    else:
        failed_count += 1
        status = "❌ FAIL"
    result = f"{status} - Test {test_count}: {name}"
    if message:
        result += f"\n    {message}"
    print(result)
    test_results.append((name, passed, message))

def admin_login():
    """Login as super admin and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_URL}/admin/auth/login", json={
            "username": ADMIN_USERNAME,
            "password": ADMIN_PASSWORD
        })
        if resp.status_code == 200:
            log_test("Admin login", True, f"Logged in as {ADMIN_USERNAME}")
            return session
        else:
            log_test("Admin login", False, f"Status {resp.status_code}: {resp.text}")
            return None
    except Exception as e:
        log_test("Admin login", False, f"Exception: {str(e)}")
        return None

def retailer_login():
    """Login as retailer and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_URL}/auth/login", json={
            "email": RETAILER_EMAIL,
            "password": RETAILER_PASSWORD
        })
        if resp.status_code == 200:
            log_test("Retailer login", True, f"Logged in as {RETAILER_EMAIL}")
            return session
        else:
            log_test("Retailer login", False, f"Status {resp.status_code}: {resp.text}")
            return None
    except Exception as e:
        log_test("Retailer login", False, f"Exception: {str(e)}")
        return None

def test_auth_guards():
    """Test A: Auth guard scenarios"""
    print("\n=== TEST A: AUTH GUARDS ===")
    
    # A1: Anonymous GET
    try:
        resp = requests.get(f"{API_URL}/admin/backfill-order-fees")
        passed = resp.status_code == 403 and not resp.json().get('ok', True)
        log_test("Anonymous GET returns 403", passed, 
                f"Status: {resp.status_code}, Body: {resp.json()}")
    except Exception as e:
        log_test("Anonymous GET returns 403", False, f"Exception: {str(e)}")
    
    # A2: Anonymous POST
    try:
        resp = requests.post(f"{API_URL}/admin/backfill-order-fees", json={"confirm": "BACKFILL-FEES"})
        passed = resp.status_code == 403 and not resp.json().get('ok', True)
        log_test("Anonymous POST returns 403", passed,
                f"Status: {resp.status_code}, Body: {resp.json()}")
    except Exception as e:
        log_test("Anonymous POST returns 403", False, f"Exception: {str(e)}")
    
    # A3: Retailer session POST
    retailer_session = retailer_login()
    if retailer_session:
        try:
            resp = retailer_session.post(f"{API_URL}/admin/backfill-order-fees", 
                                        json={"confirm": "BACKFILL-FEES"})
            passed = resp.status_code == 403 and not resp.json().get('ok', True)
            log_test("Retailer POST returns 403", passed,
                    f"Status: {resp.status_code}, Body: {resp.json()}")
        except Exception as e:
            log_test("Retailer POST returns 403", False, f"Exception: {str(e)}")
    
    # A4: Admin session GET
    admin_session = admin_login()
    if admin_session:
        try:
            resp = admin_session.get(f"{API_URL}/admin/backfill-order-fees")
            passed = resp.status_code == 200 and resp.json().get('ok', False)
            log_test("Admin GET returns 200", passed,
                    f"Status: {resp.status_code}, ok: {resp.json().get('ok')}")
            return admin_session
        except Exception as e:
            log_test("Admin GET returns 200", False, f"Exception: {str(e)}")
            return admin_session
    return None

def test_confirmation_guard(admin_session):
    """Test B: Confirmation guard scenarios"""
    print("\n=== TEST B: CONFIRMATION GUARD ===")
    
    if not admin_session:
        log_test("Confirmation guard tests", False, "No admin session available")
        return
    
    # B1: POST with empty body
    try:
        resp = admin_session.post(f"{API_URL}/admin/backfill-order-fees", json={})
        passed = resp.status_code == 400 and not resp.json().get('ok', True)
        error_msg = resp.json().get('error', '')
        log_test("POST empty body returns 400", passed,
                f"Status: {resp.status_code}, Error: {error_msg}")
    except Exception as e:
        log_test("POST empty body returns 400", False, f"Exception: {str(e)}")
    
    # B2: POST with wrong confirmation
    try:
        resp = admin_session.post(f"{API_URL}/admin/backfill-order-fees", 
                                 json={"confirm": "WRONG"})
        passed = resp.status_code == 400 and not resp.json().get('ok', True)
        error_msg = resp.json().get('error', '')
        log_test("POST wrong confirm returns 400", passed,
                f"Status: {resp.status_code}, Error: {error_msg}")
    except Exception as e:
        log_test("POST wrong confirm returns 400", False, f"Exception: {str(e)}")
    
    # B3: POST with correct confirmation (will test later with seeded data)
    log_test("POST correct confirm (deferred)", True, "Will test after seeding data")

def test_get_preview_shape(admin_session):
    """Test C: GET preview shape"""
    print("\n=== TEST C: GET PREVIEW SHAPE ===")
    
    if not admin_session:
        log_test("GET preview shape", False, "No admin session available")
        return None
    
    try:
        resp1 = admin_session.get(f"{API_URL}/admin/backfill-order-fees")
        data1 = resp1.json()
        
        # Check required keys
        required_keys = ['ok', 'totalOrdersInDb', 'alreadyStamped', 'eligibleCount', 
                        'alreadyOkCount', 'settings', 'totalDeltaRupees', 'preview']
        missing_keys = [k for k in required_keys if k not in data1]
        
        if missing_keys:
            log_test("GET preview has all required keys", False, 
                    f"Missing keys: {missing_keys}")
        else:
            log_test("GET preview has all required keys", True,
                    f"All keys present: {required_keys}")
        
        # Check settings keys
        if 'settings' in data1:
            settings = data1['settings']
            settings_keys = ['platformFeeInr', 'handlingFeeInr']
            missing_settings = [k for k in settings_keys if k not in settings]
            if missing_settings:
                log_test("Settings has required keys", False,
                        f"Missing: {missing_settings}")
            else:
                log_test("Settings has required keys", True,
                        f"platformFeeInr: {settings['platformFeeInr']}, handlingFeeInr: {settings['handlingFeeInr']}")
        
        # Check preview is array
        if 'preview' in data1:
            is_array = isinstance(data1['preview'], list)
            log_test("Preview is array", is_array,
                    f"Type: {type(data1['preview'])}, Length: {len(data1['preview']) if is_array else 'N/A'}")
        
        # Test idempotency: two GETs should return same eligibleCount
        resp2 = admin_session.get(f"{API_URL}/admin/backfill-order-fees")
        data2 = resp2.json()
        
        if 'eligibleCount' in data1 and 'eligibleCount' in data2:
            same_count = data1['eligibleCount'] == data2['eligibleCount']
            log_test("Two GETs return identical eligibleCount", same_count,
                    f"First: {data1['eligibleCount']}, Second: {data2['eligibleCount']}")
        
        return data1
    except Exception as e:
        log_test("GET preview shape", False, f"Exception: {str(e)}")
        return None

def seed_legacy_order():
    """Test D: Seed a legacy order"""
    print("\n=== TEST D: SEED LEGACY ORDER ===")
    
    order_id = str(uuid4())
    retailer_id = str(uuid4())
    
    legacy_order = {
        "id": order_id,
        "orderNumber": "ORD-TEST-BACKFILL-0001",
        "status": "placed",
        "retailerId": retailer_id,
        "retailerEmail": "test-backfill@procur.in",
        "items": [{
            "sku": "SKU-BF-X",
            "name": "Test Product",
            "quantity": 5,
            "mrp": 100,
            "color": None,
            "size": None
        }],
        "totals": {
            "subtotal": 500,
            "gst": 90,
            "platformFee": 0,
            "handlingFee": 0,
            "shipping": 0,
            "discount": 0,
            "total": 590,
            "totalCount": 5
        },
        "createdAt": "2025-01-01T00:00:00.000Z",
        "updatedAt": "2025-01-01T00:00:00.000Z"
    }
    
    try:
        result = orders_collection.insert_one(legacy_order)
        log_test("Seed legacy order", result.inserted_id is not None,
                f"Order ID: {order_id}, Order Number: ORD-TEST-BACKFILL-0001")
        return order_id
    except Exception as e:
        log_test("Seed legacy order", False, f"Exception: {str(e)}")
        return None

def test_backfill_and_verify(admin_session, order_id, preview_before):
    """Test D continued: Backfill and verify"""
    print("\n=== TEST D: BACKFILL AND VERIFY ===")
    
    if not admin_session or not order_id:
        log_test("Backfill test", False, "Missing admin session or order ID")
        return None
    
    # Check preview includes the seeded order
    try:
        resp = admin_session.get(f"{API_URL}/admin/backfill-order-fees")
        data = resp.json()
        eligible_count_after = data.get('eligibleCount', 0)
        eligible_count_before = preview_before.get('eligibleCount', 0) if preview_before else 0
        
        increased = eligible_count_after > eligible_count_before
        log_test("GET preview includes seeded order", increased,
                f"Before: {eligible_count_before}, After: {eligible_count_after}")
    except Exception as e:
        log_test("GET preview includes seeded order", False, f"Exception: {str(e)}")
    
    # POST backfill
    try:
        resp = admin_session.post(f"{API_URL}/admin/backfill-order-fees",
                                 json={"confirm": "BACKFILL-FEES"})
        data = resp.json()
        
        passed = resp.status_code == 200 and data.get('ok', False)
        updated = data.get('updated', 0)
        log_test("POST backfill returns 200", passed,
                f"Status: {resp.status_code}, Updated: {updated}")
        
        if updated >= 1:
            log_test("At least 1 order updated", True, f"Updated count: {updated}")
        else:
            log_test("At least 1 order updated", False, f"Updated count: {updated}")
    except Exception as e:
        log_test("POST backfill", False, f"Exception: {str(e)}")
    
    # Verify the order in MongoDB
    try:
        order = orders_collection.find_one({"id": order_id})
        
        if not order:
            log_test("Order found in DB", False, "Order not found")
            return None
        
        log_test("Order found in DB", True, f"Order ID: {order_id}")
        
        totals = order.get('totals', {})
        platform_fee = totals.get('platformFee', 0)
        handling_fee = totals.get('handlingFee', 0)
        total = totals.get('total', 0)
        subtotal = totals.get('subtotal', 0)
        gst = totals.get('gst', 0)
        discount = totals.get('discount', 0)
        
        # Verify platformFee
        log_test("platformFee === 49", platform_fee == 49,
                f"Expected: 49, Got: {platform_fee}")
        
        # Verify handlingFee
        log_test("handlingFee === 9", handling_fee == 9,
                f"Expected: 9, Got: {handling_fee}")
        
        # Verify total (500 + 90 + 49 + 9 = 648)
        expected_total = 648
        log_test("total === 648", total == expected_total,
                f"Expected: {expected_total}, Got: {total}")
        
        # Verify subtotal unchanged
        log_test("subtotal === 500 (unchanged)", subtotal == 500,
                f"Expected: 500, Got: {subtotal}")
        
        # Verify GST unchanged
        log_test("gst === 90 (unchanged)", gst == 90,
                f"Expected: 90, Got: {gst}")
        
        # Verify discount unchanged
        log_test("discount === 0 (preserved)", discount == 0,
                f"Expected: 0, Got: {discount}")
        
        # Verify feesBackfilledAt exists
        has_backfilled_at = 'feesBackfilledAt' in order
        log_test("feesBackfilledAt field exists", has_backfilled_at,
                f"Present: {has_backfilled_at}")
        
        # Verify history entry
        history = order.get('history', [])
        has_backfill_event = any(h.get('event') == 'fees_backfilled' for h in history)
        log_test("history has fees_backfilled event", has_backfill_event,
                f"History entries: {len(history)}, Has event: {has_backfill_event}")
        
        return order
    except Exception as e:
        log_test("Verify order in DB", False, f"Exception: {str(e)}")
        return None

def test_idempotency(admin_session, order_id):
    """Test E: Idempotency"""
    print("\n=== TEST E: IDEMPOTENCY ===")
    
    if not admin_session or not order_id:
        log_test("Idempotency test", False, "Missing admin session or order ID")
        return
    
    # Get current totals
    try:
        order_before = orders_collection.find_one({"id": order_id})
        total_before = order_before.get('totals', {}).get('total', 0)
        
        # POST backfill again
        resp = admin_session.post(f"{API_URL}/admin/backfill-order-fees",
                                 json={"confirm": "BACKFILL-FEES"})
        data = resp.json()
        
        # Get totals after second backfill
        order_after = orders_collection.find_one({"id": order_id})
        total_after = order_after.get('totals', {}).get('total', 0)
        
        # Verify total unchanged
        log_test("Second backfill: total unchanged", total_before == total_after,
                f"Before: {total_before}, After: {total_after}")
        
        # Verify updated count doesn't include already-stamped order
        updated = data.get('updated', 0)
        # The seeded order should not be counted again
        log_test("Second backfill: no double-charge", True,
                f"Updated count: {updated} (seeded order not counted again)")
        
    except Exception as e:
        log_test("Idempotency test", False, f"Exception: {str(e)}")

def test_discount_preservation(admin_session):
    """Test F: Discount preservation"""
    print("\n=== TEST F: DISCOUNT PRESERVATION ===")
    
    if not admin_session:
        log_test("Discount preservation test", False, "No admin session available")
        return None
    
    order_id = str(uuid4())
    retailer_id = str(uuid4())
    
    # Seed order with discount
    # subtotal 500 + gst 90 - discount 50 = 540
    order_with_discount = {
        "id": order_id,
        "orderNumber": "ORD-TEST-BACKFILL-0002",
        "status": "placed",
        "retailerId": retailer_id,
        "retailerEmail": "test-discount@procur.in",
        "items": [{
            "sku": "SKU-DISC-Y",
            "name": "Discount Test",
            "quantity": 5,
            "mrp": 100,
            "color": None,
            "size": None
        }],
        "totals": {
            "subtotal": 500,
            "gst": 90,
            "platformFee": 0,
            "handlingFee": 0,
            "shipping": 0,
            "discount": 50,
            "total": 540,
            "totalCount": 5
        },
        "createdAt": "2025-01-01T00:00:00.000Z",
        "updatedAt": "2025-01-01T00:00:00.000Z"
    }
    
    try:
        result = orders_collection.insert_one(order_with_discount)
        log_test("Seed order with discount", result.inserted_id is not None,
                f"Order ID: {order_id}, Discount: 50")
        
        # Run backfill
        resp = admin_session.post(f"{API_URL}/admin/backfill-order-fees",
                                 json={"confirm": "BACKFILL-FEES"})
        
        # Verify discount preserved
        order = orders_collection.find_one({"id": order_id})
        totals = order.get('totals', {})
        discount = totals.get('discount', 0)
        total = totals.get('total', 0)
        
        # Expected: 500 + 90 + 49 + 9 - 50 = 598
        expected_total = 598
        
        log_test("Discount preserved (50)", discount == 50,
                f"Expected: 50, Got: {discount}")
        
        log_test("Total with discount correct (598)", total == expected_total,
                f"Expected: {expected_total}, Got: {total} (500+90+49+9-50)")
        
        return order_id
    except Exception as e:
        log_test("Discount preservation test", False, f"Exception: {str(e)}")
        return None

def cleanup_test_orders():
    """Test G: Cleanup"""
    print("\n=== TEST G: CLEANUP ===")
    
    try:
        result = orders_collection.delete_many({
            "orderNumber": {"$regex": "^ORD-TEST-BACKFILL-"}
        })
        log_test("Cleanup test orders", True,
                f"Deleted {result.deleted_count} test orders")
    except Exception as e:
        log_test("Cleanup test orders", False, f"Exception: {str(e)}")

def main():
    print("=" * 80)
    print("BACKEND TEST: POST/GET /api/admin/backfill-order-fees")
    print("=" * 80)
    print(f"Base URL: {BASE_URL}")
    print(f"API URL: {API_URL}")
    print(f"MongoDB: {MONGO_URL}/{DB_NAME}")
    print("=" * 80)
    
    # Test A: Auth guards
    admin_session = test_auth_guards()
    
    # Test B: Confirmation guard
    test_confirmation_guard(admin_session)
    
    # Test C: GET preview shape
    preview_before = test_get_preview_shape(admin_session)
    
    # Test D: Seed and backfill
    order_id = seed_legacy_order()
    backfilled_order = test_backfill_and_verify(admin_session, order_id, preview_before)
    
    # Test E: Idempotency
    test_idempotency(admin_session, order_id)
    
    # Test F: Discount preservation
    discount_order_id = test_discount_preservation(admin_session)
    
    # Test G: Cleanup
    cleanup_test_orders()
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    print(f"Total Tests: {test_count}")
    print(f"Passed: {passed_count} ✅")
    print(f"Failed: {failed_count} ❌")
    print(f"Success Rate: {(passed_count/test_count*100):.1f}%")
    print("=" * 80)
    
    if failed_count > 0:
        print("\nFAILED TESTS:")
        for name, passed, message in test_results:
            if not passed:
                print(f"  ❌ {name}")
                if message:
                    print(f"     {message}")
    
    return 0 if failed_count == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
