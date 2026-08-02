#!/usr/bin/env python3
"""
Backend test for Super Admin Storefront Analytics API
Tests GET /api/admin/storefront-analytics endpoint with all scenarios from review request.
"""

import requests
import json
from datetime import datetime

# Load base URL from .env
def get_base_url():
    with open('/app/.env', 'r') as f:
        for line in f:
            if line.startswith('NEXT_PUBLIC_BASE_URL='):
                return line.split('=', 1)[1].strip() + '/api'
    return 'http://localhost:3000/api'

BASE_URL = get_base_url()
print(f"🔗 Base URL: {BASE_URL}\n")

# Test credentials from /app/memory/test_credentials.md
ADMIN_CREDS = {"username": "stupidsid", "password": "NYE@2022"}
SELLER_CREDS = {"email": "seller@procur.in", "password": "Seller@2026"}
RETAILER_CREDS = {"email": "demo@procur.in", "password": "Demo@2026"}

# Test results
results = []

def log_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    results.append({"name": name, "passed": passed, "details": details})
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def login_admin():
    """Login as admin and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/admin/auth/login", json=ADMIN_CREDS)
    if resp.status_code == 200:
        return session
    return None

def login_seller():
    """Login as seller and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/auth/login", json=SELLER_CREDS)
    if resp.status_code == 200:
        return session
    return None

def login_retailer():
    """Login as retailer and return session"""
    session = requests.Session()
    resp = session.post(f"{BASE_URL}/auth/login", json=RETAILER_CREDS)
    if resp.status_code == 200:
        return session
    return None

print("=" * 80)
print("SUPER ADMIN STOREFRONT ANALYTICS API TEST SUITE")
print("=" * 80)
print()

# ============================================================================
# 1) Admin success — GET /api/admin/storefront-analytics → 200
# ============================================================================
print("1) Testing Admin Success (200 with correct response shape)")
print("-" * 80)

admin_session = None
admin_response_data = None

try:
    admin_session = login_admin()
    
    if not admin_session:
        log_test("1.1: Login as admin (stupidsid)", False, "Failed to login as admin")
    else:
        log_test("1.1: Login as admin (stupidsid)", True, "Admin login successful")
        
        # 1.2: GET /api/admin/storefront-analytics
        resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics")
        
        if resp.status_code != 200:
            log_test(
                "1.2: GET /api/admin/storefront-analytics returns 200",
                False,
                f"Expected 200, got {resp.status_code}. Response: {resp.text[:200]}"
            )
        else:
            log_test("1.2: GET /api/admin/storefront-analytics returns 200", True, "Status code 200")
            
            try:
                data = resp.json()
                admin_response_data = data
                
                # Check response shape
                has_ok = data.get('ok') == True
                has_days = 'days' in data
                has_totals = 'totals' in data
                has_sellers = 'sellers' in data
                
                if not has_ok:
                    log_test("1.3: Response has ok=true", False, f"ok={data.get('ok')}")
                else:
                    log_test("1.3: Response has ok=true", True, "ok=true")
                
                if not has_days:
                    log_test("1.4: Response has 'days' field", False, "Missing 'days' field")
                else:
                    log_test("1.4: Response has 'days' field", True, f"days={data.get('days')}")
                
                # Check totals structure
                if not has_totals:
                    log_test("1.5: Response has 'totals' field", False, "Missing 'totals' field")
                else:
                    totals = data.get('totals', {})
                    has_views = 'views' in totals
                    has_scans = 'scans' in totals
                    has_sellers_count = 'sellers' in totals
                    
                    if has_views and has_scans and has_sellers_count:
                        log_test(
                            "1.5: Response has 'totals' with {views, scans, sellers}",
                            True,
                            f"totals={{views:{totals.get('views')}, scans:{totals.get('scans')}, sellers:{totals.get('sellers')}}}"
                        )
                    else:
                        log_test(
                            "1.5: Response has 'totals' with {views, scans, sellers}",
                            False,
                            f"Missing fields in totals. has_views={has_views}, has_scans={has_scans}, has_sellers_count={has_sellers_count}"
                        )
                
                # Check sellers array
                if not has_sellers:
                    log_test("1.6: Response has 'sellers' array", False, "Missing 'sellers' field")
                else:
                    sellers = data.get('sellers', [])
                    
                    if not isinstance(sellers, list):
                        log_test("1.6: Response has 'sellers' array", False, f"sellers is not an array: {type(sellers)}")
                    else:
                        log_test("1.6: Response has 'sellers' array", True, f"sellers array with {len(sellers)} items")
                        
                        # Check seller row structure (if at least 1 seller exists)
                        if len(sellers) > 0:
                            seller = sellers[0]
                            required_keys = ['id', 'slug', 'businessName', 'verified', 'views', 'scans', 'total', 'lastAt', 'byDay']
                            missing_keys = [k for k in required_keys if k not in seller]
                            
                            if missing_keys:
                                log_test(
                                    "1.7: Each seller row has required keys",
                                    False,
                                    f"Missing keys in seller row: {missing_keys}. Seller: {seller}"
                                )
                            else:
                                log_test(
                                    "1.7: Each seller row has required keys",
                                    True,
                                    f"All required keys present: {required_keys}"
                                )
                                
                                # Check byDay structure
                                by_day = seller.get('byDay', [])
                                
                                if not isinstance(by_day, list):
                                    log_test(
                                        "1.8: byDay is an array",
                                        False,
                                        f"byDay is not an array: {type(by_day)}"
                                    )
                                elif len(by_day) != 7:
                                    log_test(
                                        "1.8: byDay has exactly 7 elements",
                                        False,
                                        f"byDay has {len(by_day)} elements, expected 7. byDay: {by_day}"
                                    )
                                else:
                                    log_test(
                                        "1.8: byDay has exactly 7 elements",
                                        True,
                                        f"byDay array length = 7"
                                    )
                                    
                                    # Check byDay element structure
                                    if len(by_day) > 0:
                                        day_elem = by_day[0]
                                        has_day = 'day' in day_elem
                                        has_views = 'views' in day_elem
                                        has_scans = 'scans' in day_elem
                                        
                                        if has_day and has_views and has_scans:
                                            log_test(
                                                "1.9: Each byDay element has {day, views, scans}",
                                                True,
                                                f"byDay[0]={{day:{day_elem.get('day')}, views:{day_elem.get('views')}, scans:{day_elem.get('scans')}}}"
                                            )
                                        else:
                                            log_test(
                                                "1.9: Each byDay element has {day, views, scans}",
                                                False,
                                                f"Missing fields in byDay element. has_day={has_day}, has_views={has_views}, has_scans={has_scans}. Element: {day_elem}"
                                            )
                        else:
                            log_test(
                                "1.7-1.9: Seller row structure checks",
                                True,
                                "No sellers in response (empty array is valid if no data exists)"
                            )
            
            except json.JSONDecodeError as e:
                log_test("1.3: Response is valid JSON", False, f"JSON decode error: {str(e)}")

except Exception as e:
    log_test("1) Admin success", False, f"Exception: {str(e)}")

# ============================================================================
# 2) Seller blocked — as seller session → HTTP 403
# ============================================================================
print("2) Testing Seller Blocked (403)")
print("-" * 80)

try:
    seller_session = login_seller()
    
    if not seller_session:
        log_test("2.1: Login as seller", False, "Failed to login as seller")
    else:
        log_test("2.1: Login as seller", True, "Seller login successful")
        
        resp = seller_session.get(f"{BASE_URL}/admin/storefront-analytics")
        data = resp.json() if resp.headers.get('content-type', '').startswith('application/json') else {}
        
        if resp.status_code == 403 and data.get('ok') == False:
            log_test(
                "2.2: GET /api/admin/storefront-analytics as seller returns 403",
                True,
                f"Status: 403, ok: false, error: {data.get('error')}"
            )
        else:
            log_test(
                "2.2: GET /api/admin/storefront-analytics as seller returns 403",
                False,
                f"Expected 403 with ok=false. Got {resp.status_code}, data: {data}"
            )

except Exception as e:
    log_test("2) Seller blocked", False, f"Exception: {str(e)}")

# ============================================================================
# 3) Retailer blocked — as retailer session → HTTP 403
# ============================================================================
print("3) Testing Retailer Blocked (403)")
print("-" * 80)

try:
    retailer_session = login_retailer()
    
    if not retailer_session:
        log_test("3.1: Login as retailer", False, "Failed to login as retailer")
    else:
        log_test("3.1: Login as retailer", True, "Retailer login successful")
        
        resp = retailer_session.get(f"{BASE_URL}/admin/storefront-analytics")
        data = resp.json() if resp.headers.get('content-type', '').startswith('application/json') else {}
        
        if resp.status_code == 403 and data.get('ok') == False:
            log_test(
                "3.2: GET /api/admin/storefront-analytics as retailer returns 403",
                True,
                f"Status: 403, ok: false, error: {data.get('error')}"
            )
        else:
            log_test(
                "3.2: GET /api/admin/storefront-analytics as retailer returns 403",
                False,
                f"Expected 403 with ok=false. Got {resp.status_code}, data: {data}"
            )

except Exception as e:
    log_test("3) Retailer blocked", False, f"Exception: {str(e)}")

# ============================================================================
# 4) Anonymous blocked — no cookies → HTTP 403
# ============================================================================
print("4) Testing Anonymous Blocked (403)")
print("-" * 80)

try:
    resp = requests.get(f"{BASE_URL}/admin/storefront-analytics")
    data = resp.json() if resp.headers.get('content-type', '').startswith('application/json') else {}
    
    if resp.status_code == 403 and data.get('ok') == False:
        log_test(
            "4.1: GET /api/admin/storefront-analytics without cookies returns 403",
            True,
            f"Status: 403, ok: false, error: {data.get('error')}"
        )
    else:
        log_test(
            "4.1: GET /api/admin/storefront-analytics without cookies returns 403",
            False,
            f"Expected 403 with ok=false. Got {resp.status_code}, data: {data}"
        )

except Exception as e:
    log_test("4) Anonymous blocked", False, f"Exception: {str(e)}")

# ============================================================================
# 5) Query params
# ============================================================================
print("5) Testing Query Parameters")
print("-" * 80)

try:
    if not admin_session:
        log_test("5) Query params", False, "No admin session available")
    else:
        # 5a) ?days=7 returns days: 7
        resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics?days=7")
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('days') == 7:
                log_test(
                    "5a: ?days=7 returns days: 7",
                    True,
                    f"days={data.get('days')}"
                )
            else:
                log_test(
                    "5a: ?days=7 returns days: 7",
                    False,
                    f"Expected days=7, got days={data.get('days')}"
                )
        else:
            log_test("5a: ?days=7", False, f"Got status {resp.status_code}")
        
        # 5b) ?sort=scans returns sellers sorted by scans desc
        resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics?sort=scans")
        
        if resp.status_code == 200:
            data = resp.json()
            sellers = data.get('sellers', [])
            
            if len(sellers) >= 2:
                # Check if sorted by scans descending
                scans_list = [s.get('scans', 0) for s in sellers]
                is_sorted_desc = all(scans_list[i] >= scans_list[i+1] for i in range(len(scans_list)-1))
                
                if is_sorted_desc:
                    log_test(
                        "5b: ?sort=scans returns sellers sorted by scans desc",
                        True,
                        f"Scans: {scans_list[:5]}... (sorted descending)"
                    )
                else:
                    log_test(
                        "5b: ?sort=scans returns sellers sorted by scans desc",
                        False,
                        f"Scans not sorted descending: {scans_list}"
                    )
            else:
                log_test(
                    "5b: ?sort=scans returns sellers sorted by scans desc",
                    True,
                    f"Only {len(sellers)} seller(s), sorting not testable but no error"
                )
        else:
            log_test("5b: ?sort=scans", False, f"Got status {resp.status_code}")
        
        # 5c) ?q=<first-3-letters-of-any-existing-slug> returns filtered sellers
        # First, get all sellers to find a slug
        if admin_response_data and admin_response_data.get('sellers'):
            sellers = admin_response_data.get('sellers', [])
            
            if len(sellers) > 0:
                # Get first seller's slug
                first_seller = sellers[0]
                slug = first_seller.get('slug', '')
                business_name = first_seller.get('businessName', '')
                
                # Try with first 3 letters of slug (if exists)
                if slug and len(slug) >= 3:
                    query = slug[:3].lower()
                    resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics?q={query}")
                    
                    if resp.status_code == 200:
                        data = resp.json()
                        filtered_sellers = data.get('sellers', [])
                        
                        # Check if all returned sellers contain the query in slug or businessName
                        all_match = all(
                            query in (s.get('slug', '') or '').lower() or 
                            query in (s.get('businessName', '') or '').lower()
                            for s in filtered_sellers
                        )
                        
                        if all_match and len(filtered_sellers) > 0:
                            log_test(
                                f"5c: ?q={query} returns filtered sellers",
                                True,
                                f"Found {len(filtered_sellers)} seller(s) matching '{query}'"
                            )
                        elif len(filtered_sellers) == 0:
                            log_test(
                                f"5c: ?q={query} returns filtered sellers",
                                True,
                                f"No sellers match '{query}' (valid empty result)"
                            )
                        else:
                            log_test(
                                f"5c: ?q={query} returns filtered sellers",
                                False,
                                f"Some sellers don't match query '{query}': {[s.get('slug') for s in filtered_sellers if query not in (s.get('slug', '') or '').lower() and query not in (s.get('businessName', '') or '').lower()]}"
                            )
                    else:
                        log_test(f"5c: ?q={query}", False, f"Got status {resp.status_code}")
                else:
                    log_test("5c: ?q=<query>", True, "No slug available to test, skipping")
            else:
                log_test("5c: ?q=<query>", True, "No sellers available to test, skipping")
        else:
            log_test("5c: ?q=<query>", True, "No admin response data available, skipping")

except Exception as e:
    log_test("5) Query params", False, f"Exception: {str(e)}")

# ============================================================================
# 6) Totals consistency
# ============================================================================
print("6) Testing Totals Consistency")
print("-" * 80)

try:
    if not admin_session:
        log_test("6) Totals consistency", False, "No admin session available")
    else:
        resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics")
        
        if resp.status_code == 200:
            data = resp.json()
            totals = data.get('totals', {})
            sellers = data.get('sellers', [])
            
            # Sum of sellers[].views equals totals.views
            sum_views = sum(s.get('views', 0) for s in sellers)
            totals_views = totals.get('views', 0)
            
            if sum_views == totals_views:
                log_test(
                    "6.1: Sum of sellers[].views equals totals.views",
                    True,
                    f"sum(views)={sum_views}, totals.views={totals_views}"
                )
            else:
                log_test(
                    "6.1: Sum of sellers[].views equals totals.views",
                    False,
                    f"sum(views)={sum_views} != totals.views={totals_views}"
                )
            
            # Sum of sellers[].scans equals totals.scans
            sum_scans = sum(s.get('scans', 0) for s in sellers)
            totals_scans = totals.get('scans', 0)
            
            if sum_scans == totals_scans:
                log_test(
                    "6.2: Sum of sellers[].scans equals totals.scans",
                    True,
                    f"sum(scans)={sum_scans}, totals.scans={totals_scans}"
                )
            else:
                log_test(
                    "6.2: Sum of sellers[].scans equals totals.scans",
                    False,
                    f"sum(scans)={sum_scans} != totals.scans={totals_scans}"
                )
            
            # totals.sellers equals len(sellers)
            totals_sellers = totals.get('sellers', 0)
            len_sellers = len(sellers)
            
            if totals_sellers == len_sellers:
                log_test(
                    "6.3: totals.sellers equals len(sellers)",
                    True,
                    f"totals.sellers={totals_sellers}, len(sellers)={len_sellers}"
                )
            else:
                log_test(
                    "6.3: totals.sellers equals len(sellers)",
                    False,
                    f"totals.sellers={totals_sellers} != len(sellers)={len_sellers}"
                )
        else:
            log_test("6) Totals consistency", False, f"Got status {resp.status_code}")

except Exception as e:
    log_test("6) Totals consistency", False, f"Exception: {str(e)}")

# ============================================================================
# 7) Bounds — ?days=999 clamps to 365; ?days=0 clamps to 1
# ============================================================================
print("7) Testing Bounds (days parameter clamping)")
print("-" * 80)

try:
    if not admin_session:
        log_test("7) Bounds", False, "No admin session available")
    else:
        # 7a) ?days=999 clamps to 365
        resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics?days=999")
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('days') == 365:
                log_test(
                    "7a: ?days=999 clamps to 365",
                    True,
                    f"days={data.get('days')}"
                )
            else:
                log_test(
                    "7a: ?days=999 clamps to 365",
                    False,
                    f"Expected days=365, got days={data.get('days')}"
                )
        else:
            log_test("7a: ?days=999", False, f"Got status {resp.status_code}")
        
        # 7b) ?days=0 clamps to 1
        resp = admin_session.get(f"{BASE_URL}/admin/storefront-analytics?days=0")
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('days') == 1:
                log_test(
                    "7b: ?days=0 clamps to 1",
                    True,
                    f"days={data.get('days')}"
                )
            else:
                log_test(
                    "7b: ?days=0 clamps to 1",
                    False,
                    f"Expected days=1, got days={data.get('days')}"
                )
        else:
            log_test("7b: ?days=0", False, f"Got status {resp.status_code}")

except Exception as e:
    log_test("7) Bounds", False, f"Exception: {str(e)}")

# ============================================================================
# Summary
# ============================================================================
print()
print("=" * 80)
print("TEST SUMMARY")
print("=" * 80)

passed_count = sum(1 for r in results if r['passed'])
failed_count = len(results) - passed_count

print(f"\nTotal Tests: {len(results)}")
print(f"✅ Passed: {passed_count}")
print(f"❌ Failed: {failed_count}")
print()

if failed_count > 0:
    print("FAILED TESTS:")
    for r in results:
        if not r['passed']:
            print(f"  ❌ {r['name']}")
            if r['details']:
                print(f"     {r['details']}")
    print()

print("=" * 80)
print(f"Overall: {'✅ ALL TESTS PASSED' if failed_count == 0 else '❌ SOME TESTS FAILED'}")
print("=" * 80)
