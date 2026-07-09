#!/usr/bin/env python3
"""
Backend Testing Script for Admin Reports & Export Endpoints
============================================================
Tests the enhanced Admin Reports endpoint and new Export endpoint.
"""

import os
import sys
import requests
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_CREDS = {'username': 'stupidsid', 'password': 'NYE@2022'}
RETAILER_CREDS = {'email': 'demo@procur.in', 'password': 'Demo@2026'}
MANUFACTURER_CREDS = {'email': 'seller@procur.in', 'password': 'Seller@2026'}

def print_test(name, passed, details=''):
    """Print test result"""
    status = '✅ PASS' if passed else '❌ FAIL'
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def login_admin():
    """Login as admin and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/admin/auth/login", json=ADMIN_CREDS)
    if resp.status_code == 200:
        print("✅ Admin login successful")
        return session
    else:
        print(f"❌ Admin login failed: {resp.status_code} {resp.text}")
        return None

def login_user(creds):
    """Login as regular user and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/auth/login", json=creds)
    if resp.status_code == 200:
        return session
    return None

def test_enhanced_reports_payload(session):
    """SCENARIO 1: Enhanced reports payload"""
    print("\n" + "="*80)
    print("SCENARIO 1: Enhanced Admin Reports Payload")
    print("="*80 + "\n")
    
    try:
        resp = session.get(f"{API_BASE}/admin/reports?days=90")
        
        # Check status
        if resp.status_code != 200:
            print_test("GET /admin/reports?days=90", False, f"Expected 200, got {resp.status_code}")
            return False
        
        data = resp.json()
        
        # Check top-level structure
        if not data.get('ok'):
            print_test("Response ok field", False, f"ok={data.get('ok')}")
            return False
        
        report = data.get('report')
        if not report:
            print_test("Report object present", False, "report field missing")
            return False
        
        print_test("GET /admin/reports?days=90 - Status 200", True, f"Response: {resp.status_code}")
        
        # Check windowDays
        if report.get('windowDays') != 90:
            print_test("windowDays field", False, f"Expected 90, got {report.get('windowDays')}")
            return False
        print_test("windowDays field", True, f"windowDays={report.get('windowDays')}")
        
        # Check totals structure
        totals = report.get('totals', {})
        required_totals = ['gmv', 'gst', 'platformFee', 'handlingFee', 'commission', 'payout', 'orders', 'sellerOrders', 'items']
        missing_totals = [f for f in required_totals if f not in totals]
        
        if missing_totals:
            print_test("totals fields", False, f"Missing fields: {missing_totals}")
            return False
        print_test("totals fields", True, f"All required fields present: {required_totals}")
        
        # Check topRetailers structure
        top_retailers = report.get('topRetailers')
        if not isinstance(top_retailers, list):
            print_test("topRetailers is array", False, f"Expected array, got {type(top_retailers)}")
            return False
        print_test("topRetailers is array", True, f"Length: {len(top_retailers)}")
        
        # If non-empty, check structure
        if len(top_retailers) > 0:
            retailer = top_retailers[0]
            required_retailer_fields = ['retailerId', 'name', 'email', 'city', 'orders', 'items', 'spend']
            missing_retailer_fields = [f for f in required_retailer_fields if f not in retailer]
            if missing_retailer_fields:
                print_test("topRetailers structure", False, f"Missing fields: {missing_retailer_fields}")
                return False
            print_test("topRetailers structure", True, f"Sample: {retailer.get('name')} - {retailer.get('orders')} orders")
        else:
            print_test("topRetailers structure", True, "Empty array (no data yet)")
        
        # Check cities structure
        cities = report.get('cities')
        if not isinstance(cities, list):
            print_test("cities is array", False, f"Expected array, got {type(cities)}")
            return False
        print_test("cities is array", True, f"Length: {len(cities)}")
        
        # If non-empty, check structure
        if len(cities) > 0:
            city = cities[0]
            required_city_fields = ['city', 'state', 'orders', 'gmv', 'retailers']
            missing_city_fields = [f for f in required_city_fields if f not in city]
            if missing_city_fields:
                print_test("cities structure", False, f"Missing fields: {missing_city_fields}")
                return False
            print_test("cities structure", True, f"Sample: {city.get('city')}, {city.get('state')} - {city.get('retailers')} retailers")
        else:
            print_test("cities structure", True, "Empty array (no data yet)")
        
        # Check topSellers structure (should still be present)
        top_sellers = report.get('topSellers')
        if not isinstance(top_sellers, list):
            print_test("topSellers is array", False, f"Expected array, got {type(top_sellers)}")
            return False
        
        if len(top_sellers) > 0:
            seller = top_sellers[0]
            required_seller_fields = ['manufacturerId', 'name', 'code', 'orders', 'items', 'retailerRevenue', 'payout', 'commission']
            missing_seller_fields = [f for f in required_seller_fields if f not in seller]
            if missing_seller_fields:
                print_test("topSellers structure", False, f"Missing fields: {missing_seller_fields}")
                return False
            print_test("topSellers structure", True, f"Sample: {seller.get('name')} ({seller.get('code')}) - {seller.get('orders')} orders")
        else:
            print_test("topSellers structure", True, "Empty array (no data yet)")
        
        # Check trend
        trend = report.get('trend')
        if not isinstance(trend, list):
            print_test("trend is array", False, f"Expected array, got {type(trend)}")
            return False
        print_test("trend is array", True, f"Length: {len(trend)}")
        
        print("\n✅ SCENARIO 1 PASSED: Enhanced reports payload structure correct\n")
        return True
        
    except Exception as e:
        print_test("Enhanced reports test", False, f"Exception: {str(e)}")
        return False

def test_403_boundaries(admin_session):
    """SCENARIO 2: 403 boundaries on /admin/reports"""
    print("\n" + "="*80)
    print("SCENARIO 2: 403 Boundaries on /admin/reports")
    print("="*80 + "\n")
    
    all_passed = True
    
    # Test retailer
    retailer_session = login_user(RETAILER_CREDS)
    if retailer_session:
        resp = retailer_session.get(f"{API_BASE}/admin/reports?days=30")
        if resp.status_code == 403:
            print_test("Retailer access to /admin/reports", True, f"Correctly rejected with 403")
        else:
            print_test("Retailer access to /admin/reports", False, f"Expected 403, got {resp.status_code}")
            all_passed = False
    else:
        print_test("Retailer login", False, "Could not login as retailer")
        all_passed = False
    
    # Test manufacturer
    mfr_session = login_user(MANUFACTURER_CREDS)
    if mfr_session:
        resp = mfr_session.get(f"{API_BASE}/admin/reports?days=30")
        if resp.status_code == 403:
            print_test("Manufacturer access to /admin/reports", True, f"Correctly rejected with 403")
        else:
            print_test("Manufacturer access to /admin/reports", False, f"Expected 403, got {resp.status_code}")
            all_passed = False
    else:
        print_test("Manufacturer login", False, "Could not login as manufacturer")
        all_passed = False
    
    # Test unauthenticated
    unauth_session = requests.Session()
    resp = unauth_session.get(f"{API_BASE}/admin/reports?days=30")
    if resp.status_code == 403:
        print_test("Unauthenticated access to /admin/reports", True, f"Correctly rejected with 403")
    else:
        print_test("Unauthenticated access to /admin/reports", False, f"Expected 403, got {resp.status_code}")
        all_passed = False
    
    if all_passed:
        print("\n✅ SCENARIO 2 PASSED: All 403 boundaries working correctly\n")
    else:
        print("\n❌ SCENARIO 2 FAILED: Some boundaries not working\n")
    
    return all_passed

def test_export_csv(session):
    """SCENARIO 3: Export CSV"""
    print("\n" + "="*80)
    print("SCENARIO 3: Export CSV")
    print("="*80 + "\n")
    
    all_passed = True
    
    # Test manufacturers CSV
    resp = session.get(f"{API_BASE}/admin/reports/export?type=manufacturers&days=30&format=csv")
    
    if resp.status_code != 200:
        print_test("Export manufacturers CSV - Status", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    else:
        print_test("Export manufacturers CSV - Status", True, "200 OK")
    
    # Check Content-Type
    content_type = resp.headers.get('Content-Type', '')
    if 'text/csv' in content_type:
        print_test("Export manufacturers CSV - Content-Type", True, f"{content_type}")
    else:
        print_test("Export manufacturers CSV - Content-Type", False, f"Expected text/csv, got {content_type}")
        all_passed = False
    
    # Check Content-Disposition
    content_disp = resp.headers.get('Content-Disposition', '')
    if content_disp.startswith('attachment; filename="procur-manufacturers-'):
        print_test("Export manufacturers CSV - Content-Disposition", True, f"{content_disp[:60]}...")
    else:
        print_test("Export manufacturers CSV - Content-Disposition", False, f"Unexpected: {content_disp}")
        all_passed = False
    
    # Check body
    body = resp.text
    if len(body) > 0:
        lines = body.split('\n')
        header = lines[0] if len(lines) > 0 else ''
        expected_header = 'Rank,Manufacturer,Code,Sub-orders,Items,Retailer Revenue (₹),Payout (₹),Commission (₹)'
        if header == expected_header:
            print_test("Export manufacturers CSV - Header", True, f"Correct header row")
        else:
            print_test("Export manufacturers CSV - Header", False, f"Expected: {expected_header}\nGot: {header}")
            all_passed = False
        print_test("Export manufacturers CSV - Body", True, f"Non-empty body ({len(body)} bytes, {len(lines)} lines)")
    else:
        print_test("Export manufacturers CSV - Body", False, "Empty body")
        all_passed = False
    
    # Test retailers CSV
    resp = session.get(f"{API_BASE}/admin/reports/export?type=retailers&days=30&format=csv")
    
    if resp.status_code == 200:
        body = resp.text
        lines = body.split('\n')
        header = lines[0] if len(lines) > 0 else ''
        expected_header = 'Rank,Retailer,Email,City,Orders,Items,Total Spend (₹)'
        if header == expected_header:
            print_test("Export retailers CSV - Header", True, f"Correct header row")
        else:
            print_test("Export retailers CSV - Header", False, f"Expected: {expected_header}\nGot: {header}")
            all_passed = False
    else:
        print_test("Export retailers CSV", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    # Test cities CSV
    resp = session.get(f"{API_BASE}/admin/reports/export?type=cities&days=30&format=csv")
    
    if resp.status_code == 200:
        body = resp.text
        lines = body.split('\n')
        header = lines[0] if len(lines) > 0 else ''
        expected_header = 'Rank,City,State,Orders,GMV (₹),Unique Retailers'
        if header == expected_header:
            print_test("Export cities CSV - Header", True, f"Correct header row")
        else:
            print_test("Export cities CSV - Header", False, f"Expected: {expected_header}\nGot: {header}")
            all_passed = False
    else:
        print_test("Export cities CSV", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    if all_passed:
        print("\n✅ SCENARIO 3 PASSED: CSV export working correctly\n")
    else:
        print("\n❌ SCENARIO 3 FAILED: Some CSV exports not working\n")
    
    return all_passed

def test_export_xlsx(session):
    """SCENARIO 4: Export XLSX"""
    print("\n" + "="*80)
    print("SCENARIO 4: Export XLSX")
    print("="*80 + "\n")
    
    all_passed = True
    
    # Test retailers XLSX
    resp = session.get(f"{API_BASE}/admin/reports/export?type=retailers&days=30&format=xlsx")
    
    if resp.status_code != 200:
        print_test("Export retailers XLSX - Status", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    else:
        print_test("Export retailers XLSX - Status", True, "200 OK")
    
    # Check Content-Type
    content_type = resp.headers.get('Content-Type', '')
    if 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' in content_type:
        print_test("Export retailers XLSX - Content-Type", True, f"Correct XLSX content type")
    else:
        print_test("Export retailers XLSX - Content-Type", False, f"Expected XLSX content type, got {content_type}")
        all_passed = False
    
    # Check Content-Disposition
    content_disp = resp.headers.get('Content-Disposition', '')
    if '.xlsx' in content_disp:
        print_test("Export retailers XLSX - Content-Disposition", True, f"Contains .xlsx extension")
    else:
        print_test("Export retailers XLSX - Content-Disposition", False, f"Missing .xlsx: {content_disp}")
        all_passed = False
    
    # Check body is binary and has ZIP magic (XLSX is a ZIP file)
    body = resp.content
    if len(body) > 100:
        print_test("Export retailers XLSX - Body size", True, f"{len(body)} bytes")
        # Check for ZIP magic bytes (PK\x03\x04)
        if body[:4] == b'PK\x03\x04':
            print_test("Export retailers XLSX - ZIP magic", True, "First 4 bytes = PK\\x03\\x04 (ZIP)")
        else:
            print_test("Export retailers XLSX - ZIP magic", False, f"First 4 bytes: {body[:4].hex()}")
            all_passed = False
    else:
        print_test("Export retailers XLSX - Body size", False, f"Too small: {len(body)} bytes")
        all_passed = False
    
    # Test format=excel (should behave same as xlsx)
    resp = session.get(f"{API_BASE}/admin/reports/export?type=manufacturers&days=30&format=excel")
    
    if resp.status_code == 200:
        content_type = resp.headers.get('Content-Type', '')
        if 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' in content_type:
            print_test("Export format=excel", True, "Behaves same as xlsx")
        else:
            print_test("Export format=excel", False, f"Expected XLSX content type, got {content_type}")
            all_passed = False
    else:
        print_test("Export format=excel", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    if all_passed:
        print("\n✅ SCENARIO 4 PASSED: XLSX export working correctly\n")
    else:
        print("\n❌ SCENARIO 4 FAILED: Some XLSX exports not working\n")
    
    return all_passed

def test_export_pdf(session):
    """SCENARIO 5: Export PDF"""
    print("\n" + "="*80)
    print("SCENARIO 5: Export PDF")
    print("="*80 + "\n")
    
    all_passed = True
    
    # Test summary PDF
    resp = session.get(f"{API_BASE}/admin/reports/export?type=summary&days=30&format=pdf")
    
    if resp.status_code != 200:
        print_test("Export summary PDF - Status", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    else:
        print_test("Export summary PDF - Status", True, "200 OK")
    
    # Check Content-Type
    content_type = resp.headers.get('Content-Type', '')
    if 'application/pdf' in content_type:
        print_test("Export summary PDF - Content-Type", True, f"{content_type}")
    else:
        print_test("Export summary PDF - Content-Type", False, f"Expected application/pdf, got {content_type}")
        all_passed = False
    
    # Check Content-Disposition
    content_disp = resp.headers.get('Content-Disposition', '')
    if '.pdf' in content_disp:
        print_test("Export summary PDF - Content-Disposition", True, f"Contains .pdf extension")
    else:
        print_test("Export summary PDF - Content-Disposition", False, f"Missing .pdf: {content_disp}")
        all_passed = False
    
    # Check body is binary and has PDF magic
    body = resp.content
    if len(body) > 500:
        print_test("Export summary PDF - Body size", True, f"{len(body)} bytes")
        # Check for PDF magic bytes (%PDF)
        if body[:4] == b'%PDF':
            print_test("Export summary PDF - PDF magic", True, "First 4 bytes = %PDF")
        else:
            print_test("Export summary PDF - PDF magic", False, f"First 4 bytes: {body[:4]}")
            all_passed = False
    else:
        print_test("Export summary PDF - Body size", False, f"Too small: {len(body)} bytes")
        all_passed = False
    
    if all_passed:
        print("\n✅ SCENARIO 5 PASSED: PDF export working correctly\n")
    else:
        print("\n❌ SCENARIO 5 FAILED: PDF export not working\n")
    
    return all_passed

def test_export_auth_boundaries(admin_session):
    """SCENARIO 6: Export auth boundaries"""
    print("\n" + "="*80)
    print("SCENARIO 6: Export Auth Boundaries")
    print("="*80 + "\n")
    
    all_passed = True
    
    # Test retailer
    retailer_session = login_user(RETAILER_CREDS)
    if retailer_session:
        resp = retailer_session.get(f"{API_BASE}/admin/reports/export?type=manufacturers&days=30&format=csv")
        if resp.status_code == 403:
            print_test("Retailer access to export", True, f"Correctly rejected with 403")
        else:
            print_test("Retailer access to export", False, f"Expected 403, got {resp.status_code}")
            all_passed = False
    else:
        print_test("Retailer login", False, "Could not login as retailer")
        all_passed = False
    
    # Test manufacturer
    mfr_session = login_user(MANUFACTURER_CREDS)
    if mfr_session:
        resp = mfr_session.get(f"{API_BASE}/admin/reports/export?type=retailers&days=30&format=xlsx")
        if resp.status_code == 403:
            print_test("Manufacturer access to export", True, f"Correctly rejected with 403")
        else:
            print_test("Manufacturer access to export", False, f"Expected 403, got {resp.status_code}")
            all_passed = False
    else:
        print_test("Manufacturer login", False, "Could not login as manufacturer")
        all_passed = False
    
    # Test unauthenticated
    unauth_session = requests.Session()
    resp = unauth_session.get(f"{API_BASE}/admin/reports/export?type=summary&days=30&format=pdf")
    if resp.status_code == 403:
        print_test("Unauthenticated access to export", True, f"Correctly rejected with 403")
    else:
        print_test("Unauthenticated access to export", False, f"Expected 403, got {resp.status_code}")
        all_passed = False
    
    if all_passed:
        print("\n✅ SCENARIO 6 PASSED: All export auth boundaries working correctly\n")
    else:
        print("\n❌ SCENARIO 6 FAILED: Some export boundaries not working\n")
    
    return all_passed

def test_bad_params(session):
    """SCENARIO 7: Bad params"""
    print("\n" + "="*80)
    print("SCENARIO 7: Bad Params Handling")
    print("="*80 + "\n")
    
    all_passed = True
    
    # Test format=unknown (should default to CSV)
    resp = session.get(f"{API_BASE}/admin/reports/export?type=manufacturers&days=30&format=unknown")
    if resp.status_code == 200:
        content_type = resp.headers.get('Content-Type', '')
        if 'text/csv' in content_type:
            print_test("format=unknown defaults to CSV", True, f"Content-Type: {content_type}")
        else:
            print_test("format=unknown defaults to CSV", False, f"Expected text/csv, got {content_type}")
            all_passed = False
    else:
        print_test("format=unknown", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    # Test type=unknown (should default to summary)
    resp = session.get(f"{API_BASE}/admin/reports/export?type=unknown&days=30&format=csv")
    if resp.status_code == 200:
        body = resp.text
        lines = body.split('\n')
        header = lines[0] if len(lines) > 0 else ''
        if header == 'Metric,Value':
            print_test("type=unknown defaults to summary", True, f"Header: {header}")
        else:
            print_test("type=unknown defaults to summary", False, f"Expected 'Metric,Value', got {header}")
            all_passed = False
    else:
        print_test("type=unknown", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    # Test days=9999 (should be clamped to 365)
    resp = session.get(f"{API_BASE}/admin/reports?days=9999")
    if resp.status_code == 200:
        data = resp.json()
        window_days = data.get('report', {}).get('windowDays')
        if window_days == 365:
            print_test("days=9999 clamped to 365", True, f"windowDays={window_days}")
        else:
            print_test("days=9999 clamped to 365", False, f"Expected 365, got {window_days}")
            all_passed = False
    else:
        print_test("days=9999", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    # Test days=0 (should be clamped to 1)
    resp = session.get(f"{API_BASE}/admin/reports?days=0")
    if resp.status_code == 200:
        data = resp.json()
        window_days = data.get('report', {}).get('windowDays')
        if window_days == 1:
            print_test("days=0 clamped to 1", True, f"windowDays={window_days}")
        else:
            print_test("days=0 clamped to 1", False, f"Expected 1, got {window_days}")
            all_passed = False
    else:
        print_test("days=0", False, f"Expected 200, got {resp.status_code}")
        all_passed = False
    
    if all_passed:
        print("\n✅ SCENARIO 7 PASSED: Bad params handled correctly\n")
    else:
        print("\n❌ SCENARIO 7 FAILED: Some param handling not working\n")
    
    return all_passed

def main():
    """Main test runner"""
    print("\n" + "="*80)
    print("ADMIN REPORTS & EXPORT BACKEND TESTING")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print("="*80 + "\n")
    
    # Login as admin
    admin_session = login_admin()
    if not admin_session:
        print("❌ FATAL: Could not login as admin. Aborting tests.")
        sys.exit(1)
    
    results = []
    
    # Run all scenarios
    results.append(("SCENARIO 1: Enhanced Reports Payload", test_enhanced_reports_payload(admin_session)))
    results.append(("SCENARIO 2: 403 Boundaries", test_403_boundaries(admin_session)))
    results.append(("SCENARIO 3: Export CSV", test_export_csv(admin_session)))
    results.append(("SCENARIO 4: Export XLSX", test_export_xlsx(admin_session)))
    results.append(("SCENARIO 5: Export PDF", test_export_pdf(admin_session)))
    results.append(("SCENARIO 6: Export Auth Boundaries", test_export_auth_boundaries(admin_session)))
    results.append(("SCENARIO 7: Bad Params", test_bad_params(admin_session)))
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80 + "\n")
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {name}")
    
    print(f"\n{'='*80}")
    print(f"TOTAL: {passed}/{total} scenarios passed ({passed*100//total}%)")
    print(f"{'='*80}\n")
    
    if passed == total:
        print("✅ ALL TESTS PASSED - Admin Reports & Export endpoints working correctly\n")
        sys.exit(0)
    else:
        print(f"❌ {total - passed} SCENARIO(S) FAILED - See details above\n")
        sys.exit(1)

if __name__ == '__main__':
    main()
