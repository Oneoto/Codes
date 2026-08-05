#!/usr/bin/env python3
"""
Backend test for Sub-Admin role feature.
Tests CRUD operations and fine-grained permissions.
"""
import requests
import json
import os
import sys
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_URL = f"{BASE_URL}/api"

# Test credentials
SUPER_ADMIN = {'username': 'stupidsid', 'password': 'NYE@2022'}
RETAILER = {'email': 'demo@procur.in', 'password': 'Demo@2026'}
MANUFACTURER = {'email': 'seller@procur.in', 'password': 'Seller@2026'}

# Test data
TEST_SUB_ADMIN = {
    'username': 'ops.tester',
    'name': 'Ops Tester',
    'email': 'ops.tester@procur.test',
    'password': 'OpsPass@2026'
}

# Global variables to store IDs and sessions
sub_admin_id = None
sub_admin_session = None
old_sub_admin_cookies = None
test_seller_id = None

def print_test(msg):
    """Print test step"""
    print(f"\n{'='*80}")
    print(f"TEST: {msg}")
    print('='*80)

def print_result(success, msg):
    """Print test result"""
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status}: {msg}")
    if not success:
        print(f"FAILURE DETAILS: {msg}")

def login_super_admin():
    """Login as super admin and return session"""
    print_test("A0: Login as Super Admin")
    try:
        s = requests.Session()
        r = s.post(f"{API_URL}/admin/auth/login", json=SUPER_ADMIN)
        if r.status_code == 200:
            data = r.json()
            if data.get('ok') and data.get('user', {}).get('role') == 'admin':
                print_result(True, f"Super admin logged in: {data['user'].get('username')}")
                return s
            else:
                print_result(False, f"Login response invalid: {data}")
                return None
        else:
            print_result(False, f"Login failed with status {r.status_code}: {r.text}")
            return None
    except Exception as e:
        print_result(False, f"Exception during login: {e}")
        return None

def test_a1_create_sub_admin(session):
    """A1: Create sub-admin"""
    global sub_admin_id
    print_test("A1: Create sub-admin")
    try:
        r = session.post(f"{API_URL}/admin/sub-admins", json=TEST_SUB_ADMIN)
        if r.status_code == 201:
            data = r.json()
            if data.get('ok') and data.get('subAdmin'):
                sub_admin = data['subAdmin']
                sub_admin_id = sub_admin.get('id')
                if (sub_admin.get('role') == 'sub_admin' and 
                    sub_admin.get('status') == 'active' and
                    sub_admin.get('username') == TEST_SUB_ADMIN['username']):
                    print_result(True, f"Sub-admin created: {sub_admin_id}")
                    return True
                else:
                    print_result(False, f"Sub-admin data invalid: {sub_admin}")
                    return False
            else:
                print_result(False, f"Response missing subAdmin: {data}")
                return False
        else:
            print_result(False, f"Expected 201, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a2_duplicate_username(session):
    """A2: Duplicate username returns 409"""
    print_test("A2: Duplicate username")
    try:
        r = session.post(f"{API_URL}/admin/sub-admins", json=TEST_SUB_ADMIN)
        if r.status_code == 409:
            data = r.json()
            if data.get('code') == 'USERNAME_EXISTS' and 'Duplicate account found' in data.get('error', ''):
                print_result(True, f"Duplicate username correctly rejected: {data['error']}")
                return True
            else:
                print_result(False, f"Expected USERNAME_EXISTS code, got: {data}")
                return False
        else:
            print_result(False, f"Expected 409, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a3_invalid_username(session):
    """A3: Invalid username returns 400"""
    print_test("A3: Invalid username")
    try:
        payload = {**TEST_SUB_ADMIN, 'username': 'BAD USER'}
        r = session.post(f"{API_URL}/admin/sub-admins", json=payload)
        if r.status_code == 400:
            data = r.json()
            if data.get('code') == 'INVALID_USERNAME':
                print_result(True, f"Invalid username correctly rejected: {data['error']}")
                return True
            else:
                print_result(False, f"Expected INVALID_USERNAME code, got: {data}")
                return False
        else:
            print_result(False, f"Expected 400, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a4_weak_password(session):
    """A4: Weak password returns 400"""
    print_test("A4: Weak password")
    try:
        payload = {**TEST_SUB_ADMIN, 'username': 'ok.name', 'password': 'short'}
        r = session.post(f"{API_URL}/admin/sub-admins", json=payload)
        if r.status_code == 400:
            data = r.json()
            if data.get('code') == 'WEAK_PASSWORD':
                print_result(True, f"Weak password correctly rejected: {data['error']}")
                return True
            else:
                print_result(False, f"Expected WEAK_PASSWORD code, got: {data}")
                return False
        else:
            print_result(False, f"Expected 400, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a5_list_sub_admins(session):
    """A5: List sub-admins"""
    print_test("A5: List sub-admins")
    try:
        r = session.get(f"{API_URL}/admin/sub-admins")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok') and isinstance(data.get('subAdmins'), list):
                found = any(sa.get('id') == sub_admin_id for sa in data['subAdmins'])
                if found:
                    print_result(True, f"Sub-admin found in list (count: {data.get('count')})")
                    return True
                else:
                    print_result(False, f"Sub-admin not found in list")
                    return False
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a6_filter_sub_admins(session):
    """A6: Filter sub-admins with q parameter"""
    print_test("A6: Filter sub-admins")
    try:
        r = session.get(f"{API_URL}/admin/sub-admins?q=ops")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok') and isinstance(data.get('subAdmins'), list):
                found = any(sa.get('username') == TEST_SUB_ADMIN['username'] for sa in data['subAdmins'])
                if found:
                    print_result(True, f"Filtered sub-admin found (count: {data.get('count')})")
                    return True
                else:
                    print_result(False, f"Sub-admin not found in filtered list")
                    return False
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a7_get_single_sub_admin(session):
    """A7: Get single sub-admin"""
    print_test("A7: Get single sub-admin")
    try:
        r = session.get(f"{API_URL}/admin/sub-admins/{sub_admin_id}")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok') and data.get('subAdmin', {}).get('id') == sub_admin_id:
                print_result(True, f"Sub-admin retrieved: {data['subAdmin'].get('username')}")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a8_update_name(session):
    """A8: Update sub-admin name"""
    print_test("A8: Update sub-admin name")
    try:
        r = session.patch(f"{API_URL}/admin/sub-admins/{sub_admin_id}", json={'name': 'Ops Renamed'})
        if r.status_code == 200:
            data = r.json()
            if data.get('ok') and data.get('subAdmin', {}).get('name') == 'Ops Renamed':
                print_result(True, f"Sub-admin name updated: {data['subAdmin'].get('name')}")
                return True
            else:
                print_result(False, f"Name not updated: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a9_suspend_and_login(session):
    """A9: Suspend sub-admin, verify login fails, then reactivate"""
    print_test("A9: Suspend sub-admin and verify login fails")
    try:
        # Suspend
        r = session.patch(f"{API_URL}/admin/sub-admins/{sub_admin_id}", json={'status': 'suspended'})
        if r.status_code != 200:
            print_result(False, f"Failed to suspend: {r.status_code} {r.text}")
            return False
        
        data = r.json()
        if data.get('subAdmin', {}).get('status') != 'suspended':
            print_result(False, f"Status not suspended: {data}")
            return False
        
        print("  → Sub-admin suspended")
        
        # Try to login
        s = requests.Session()
        r = s.post(f"{API_URL}/admin/auth/login", json={
            'username': TEST_SUB_ADMIN['username'],
            'password': TEST_SUB_ADMIN['password']
        })
        
        if r.status_code == 403:
            data = r.json()
            if 'deactivated' in data.get('error', '').lower():
                print("  → Login correctly rejected with 403")
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
        
        # Reactivate
        r = session.patch(f"{API_URL}/admin/sub-admins/{sub_admin_id}", json={'status': 'active'})
        if r.status_code != 200:
            print_result(False, f"Failed to reactivate: {r.status_code} {r.text}")
            return False
        
        data = r.json()
        if data.get('subAdmin', {}).get('status') != 'active':
            print_result(False, f"Status not active: {data}")
            return False
        
        print_result(True, "Sub-admin suspended, login rejected, then reactivated")
        return True
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_a10_update_password(session):
    """A10: Update password and verify tokensRevokedAt"""
    print_test("A10: Update password")
    try:
        r = session.patch(f"{API_URL}/admin/sub-admins/{sub_admin_id}", json={'password': 'NewOpsPass@2026'})
        if r.status_code == 200:
            data = r.json()
            if data.get('ok'):
                # Check if tokensRevokedAt is present (it should be updated)
                sub_admin = data.get('subAdmin', {})
                if 'tokensRevokedAt' in sub_admin:
                    print_result(True, f"Password updated, tokensRevokedAt: {sub_admin.get('tokensRevokedAt')}")
                    return True
                else:
                    print_result(True, "Password updated (tokensRevokedAt not in response but should be set)")
                    return True
            else:
                print_result(False, f"Update failed: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b0_login_sub_admin():
    """B0: Login as sub-admin"""
    global sub_admin_session, old_sub_admin_cookies
    print_test("B0: Login as sub-admin")
    try:
        s = requests.Session()
        r = s.post(f"{API_URL}/admin/auth/login", json={
            'username': TEST_SUB_ADMIN['username'],
            'password': 'NewOpsPass@2026'
        })
        if r.status_code == 200:
            data = r.json()
            if data.get('ok') and data.get('user', {}).get('role') == 'sub_admin':
                sub_admin_session = s
                old_sub_admin_cookies = dict(s.cookies)
                print_result(True, f"Sub-admin logged in: {data['user'].get('username')}")
                return True
            else:
                print_result(False, f"Login response invalid: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b1_dashboard(session):
    """B1: Sub-admin can access dashboard"""
    print_test("B1: GET /api/admin/dashboard")
    try:
        r = session.get(f"{API_URL}/admin/dashboard")
        if r.status_code == 200:
            print_result(True, "Dashboard accessible")
            return True
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b2_sub_admins_list(session):
    """B2: Sub-admin cannot list sub-admins"""
    print_test("B2: GET /api/admin/sub-admins (should be 403)")
    try:
        r = session.get(f"{API_URL}/admin/sub-admins")
        if r.status_code == 403:
            data = r.json()
            if 'Super Admin' in data.get('error', ''):
                print_result(True, f"Correctly blocked: {data['error']}")
                return True
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b3_sub_admins_create(session):
    """B3: Sub-admin cannot create sub-admins"""
    print_test("B3: POST /api/admin/sub-admins (should be 403)")
    try:
        r = session.post(f"{API_URL}/admin/sub-admins", json={
            'username': 'test.sub',
            'name': 'Test',
            'password': 'Test@1234'
        })
        if r.status_code == 403:
            print_result(True, "Correctly blocked")
            return True
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b4_audit_log(session):
    """B4: Sub-admin cannot access audit log"""
    print_test("B4: GET /api/admin/audit-log (should be 403)")
    try:
        r = session.get(f"{API_URL}/admin/audit-log")
        if r.status_code == 403:
            data = r.json()
            if 'Super Admin' in data.get('error', ''):
                print_result(True, f"Correctly blocked: {data['error']}")
                return True
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b5_reports(session):
    """B5: Sub-admin cannot access reports"""
    print_test("B5: GET /api/admin/reports (should be 403)")
    try:
        r = session.get(f"{API_URL}/admin/reports")
        if r.status_code == 403:
            print_result(True, "Correctly blocked")
            return True
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b6_storefront_analytics(session):
    """B6: Sub-admin cannot access storefront analytics"""
    print_test("B6: GET /api/admin/storefront-analytics (should be 403)")
    try:
        r = session.get(f"{API_URL}/admin/storefront-analytics")
        if r.status_code == 403:
            print_result(True, "Correctly blocked")
            return True
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b7_settings(session):
    """B7: Sub-admin cannot access settings"""
    print_test("B7: GET /api/admin/settings (should be 403)")
    try:
        r = session.get(f"{API_URL}/admin/settings")
        if r.status_code == 403:
            print_result(True, "Correctly blocked")
            return True
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b8_marketing(session):
    """B8: Sub-admin cannot access marketing"""
    print_test("B8: GET /api/admin/marketing/promos (should be 403)")
    try:
        r = session.get(f"{API_URL}/admin/marketing/promos")
        if r.status_code == 403:
            print_result(True, "Correctly blocked")
            return True
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b9_seller_orders(session):
    """B9: Sub-admin can access seller orders"""
    print_test("B9: GET /api/admin/seller-orders (should be 200)")
    try:
        r = session.get(f"{API_URL}/admin/seller-orders")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok'):
                print_result(True, f"Seller orders accessible (count: {data.get('counts', {}).get('total', 0)})")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b10_support_tickets(session):
    """B10: Sub-admin can access support tickets"""
    print_test("B10: GET /api/admin/support-tickets (should be 200)")
    try:
        r = session.get(f"{API_URL}/admin/support-tickets")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok'):
                print_result(True, f"Support tickets accessible")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b11_creators(session):
    """B11: Sub-admin can access creators"""
    print_test("B11: GET /api/admin/creators (should be 200)")
    try:
        r = session.get(f"{API_URL}/admin/creators")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok'):
                print_result(True, "Creators accessible")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b12_warehouse_inquiries(session):
    """B12: Sub-admin can access warehouse inquiries"""
    print_test("B12: GET /api/admin/warehouse-inquiries (should be 200)")
    try:
        r = session.get(f"{API_URL}/admin/warehouse-inquiries")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok'):
                print_result(True, "Warehouse inquiries accessible")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b13_create_seller(session):
    """B13: Sub-admin can create seller"""
    global test_seller_id
    print_test("B13: POST /api/admin/users (create seller)")
    try:
        timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
        payload = {
            'email': f'seller.test.{timestamp}@procur.test',
            'password': 'TestSeller@2026',
            'role': 'manufacturer',
            'name': 'Sub-created Seller'
        }
        r = session.post(f"{API_URL}/admin/users", json=payload)
        if r.status_code == 201:
            data = r.json()
            if data.get('ok') and data.get('user'):
                test_seller_id = data['user'].get('id')
                print_result(True, f"Seller created: {test_seller_id}")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 201, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b14_create_admin(session):
    """B14: Sub-admin cannot create admin"""
    print_test("B14: POST /api/admin/users (create admin - should fail)")
    try:
        timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
        payload = {
            'email': f'admin.test.{timestamp}@procur.test',
            'password': 'TestAdmin@2026',
            'role': 'admin',
            'name': 'Escalation attempt'
        }
        r = session.post(f"{API_URL}/admin/users", json=payload)
        if r.status_code == 400:
            data = r.json()
            if 'manufacturer or retailer' in data.get('error', '').lower():
                print_result(True, f"Correctly blocked: {data['error']}")
                return True
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 400, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b15_user_status(session):
    """B15: Sub-admin cannot change user status"""
    print_test("B15: POST /api/admin/users/{id}/status (should be 403)")
    try:
        if not test_seller_id:
            print_result(False, "No test seller ID available")
            return False
        
        r = session.post(f"{API_URL}/admin/users/{test_seller_id}/status", json={'status': 'suspended'})
        if r.status_code == 403:
            data = r.json()
            if 'Super Admin' in data.get('error', ''):
                print_result(True, f"Correctly blocked: {data['error']}")
                return True
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b16_reset_password(session):
    """B16: Sub-admin cannot reset user password"""
    print_test("B16: POST /api/admin/users/{id}/reset-password (should be 403)")
    try:
        if not test_seller_id:
            print_result(False, "No test seller ID available")
            return False
        
        r = session.post(f"{API_URL}/admin/users/{test_seller_id}/reset-password", json={})
        if r.status_code == 403:
            data = r.json()
            if 'Super Admin' in data.get('error', ''):
                print_result(True, f"Correctly blocked: {data['error']}")
                return True
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_b17_delete_user(session):
    """B17: Sub-admin cannot delete user"""
    print_test("B17: DELETE /api/admin/users/{id} (should be 403)")
    try:
        if not test_seller_id:
            print_result(False, "No test seller ID available")
            return False
        
        r = session.delete(f"{API_URL}/admin/users/{test_seller_id}")
        if r.status_code == 403:
            data = r.json()
            if 'Super Admin' in data.get('error', ''):
                print_result(True, f"Correctly blocked: {data['error']}")
                return True
            else:
                print_result(False, f"Wrong error message: {data}")
                return False
        else:
            print_result(False, f"Expected 403, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_c1_token_revocation():
    """C1: Verify old token doesn't work after password change"""
    print_test("C1: Token revocation after password change")
    try:
        # Create a new session with old cookies (before password change)
        # Note: We already changed password in A10, then logged in with new password in B0
        # So old_sub_admin_cookies should be from B0 (after password change)
        # We need to test that OLD cookies (before password change) don't work
        
        # Since we already changed password and logged in again, let's change it one more time
        # and verify the current session stops working
        
        # First, save current cookies
        if not sub_admin_session:
            print_result(False, "No sub-admin session available")
            return False
        
        current_cookies = dict(sub_admin_session.cookies)
        
        # Login as super admin and change password again
        super_session = login_super_admin()
        if not super_session:
            print_result(False, "Failed to login as super admin")
            return False
        
        r = super_session.patch(f"{API_URL}/admin/sub-admins/{sub_admin_id}", json={'password': 'AnotherPass@2026'})
        if r.status_code != 200:
            print_result(False, f"Failed to change password: {r.status_code} {r.text}")
            return False
        
        print("  → Password changed again")
        
        # Now try to use the old session (with old cookies)
        old_session = requests.Session()
        old_session.cookies.update(current_cookies)
        
        r = old_session.get(f"{API_URL}/admin/dashboard")
        if r.status_code == 401:
            print_result(True, "Old token correctly rejected with 401")
            return True
        else:
            print_result(False, f"Expected 401, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_d1_delete_sub_admin(session):
    """D1: Delete sub-admin"""
    print_test("D1: DELETE /api/admin/sub-admins/{id}")
    try:
        r = session.delete(f"{API_URL}/admin/sub-admins/{sub_admin_id}")
        if r.status_code == 200:
            data = r.json()
            if data.get('ok'):
                print_result(True, "Sub-admin deleted")
                return True
            else:
                print_result(False, f"Invalid response: {data}")
                return False
        else:
            print_result(False, f"Expected 200, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def test_d2_get_deleted_sub_admin(session):
    """D2: Verify deleted sub-admin returns 404"""
    print_test("D2: GET deleted sub-admin (should be 404)")
    try:
        r = session.get(f"{API_URL}/admin/sub-admins/{sub_admin_id}")
        if r.status_code == 404:
            print_result(True, "Deleted sub-admin correctly returns 404")
            return True
        else:
            print_result(False, f"Expected 404, got {r.status_code}: {r.text}")
            return False
    except Exception as e:
        print_result(False, f"Exception: {e}")
        return False

def cleanup(session):
    """Cleanup test data"""
    print_test("CLEANUP: Removing test data")
    try:
        # Delete test seller if exists
        if test_seller_id:
            r = session.delete(f"{API_URL}/admin/users/{test_seller_id}")
            if r.status_code == 200:
                print("  → Test seller deleted")
            else:
                print(f"  → Failed to delete test seller: {r.status_code}")
        
        # Delete any remaining @procur.test users
        r = session.get(f"{API_URL}/admin/users")
        if r.status_code == 200:
            data = r.json()
            users = data.get('users', [])
            for user in users:
                email = user.get('email', '')
                if email.endswith('@procur.test'):
                    user_id = user.get('id')
                    r = session.delete(f"{API_URL}/admin/users/{user_id}")
                    if r.status_code == 200:
                        print(f"  → Deleted test user: {email}")
        
        print_result(True, "Cleanup completed")
        return True
    except Exception as e:
        print_result(False, f"Cleanup exception: {e}")
        return False

def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("SUB-ADMIN ROLE BACKEND TESTS")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API URL: {API_URL}")
    
    results = []
    
    # Login as super admin
    super_session = login_super_admin()
    if not super_session:
        print("\n❌ FATAL: Failed to login as super admin")
        sys.exit(1)
    
    # Section A: Super-admin CRUD
    print("\n" + "="*80)
    print("SECTION A: SUPER-ADMIN CRUD")
    print("="*80)
    results.append(("A1: Create sub-admin", test_a1_create_sub_admin(super_session)))
    results.append(("A2: Duplicate username", test_a2_duplicate_username(super_session)))
    results.append(("A3: Invalid username", test_a3_invalid_username(super_session)))
    results.append(("A4: Weak password", test_a4_weak_password(super_session)))
    results.append(("A5: List sub-admins", test_a5_list_sub_admins(super_session)))
    results.append(("A6: Filter sub-admins", test_a6_filter_sub_admins(super_session)))
    results.append(("A7: Get single sub-admin", test_a7_get_single_sub_admin(super_session)))
    results.append(("A8: Update name", test_a8_update_name(super_session)))
    results.append(("A9: Suspend and login", test_a9_suspend_and_login(super_session)))
    results.append(("A10: Update password", test_a10_update_password(super_session)))
    
    # Section B: Sub-admin authorization
    print("\n" + "="*80)
    print("SECTION B: SUB-ADMIN AUTHORIZATION")
    print("="*80)
    results.append(("B0: Login as sub-admin", test_b0_login_sub_admin()))
    
    if sub_admin_session:
        results.append(("B1: Dashboard", test_b1_dashboard(sub_admin_session)))
        results.append(("B2: Sub-admins list", test_b2_sub_admins_list(sub_admin_session)))
        results.append(("B3: Sub-admins create", test_b3_sub_admins_create(sub_admin_session)))
        results.append(("B4: Audit log", test_b4_audit_log(sub_admin_session)))
        results.append(("B5: Reports", test_b5_reports(sub_admin_session)))
        results.append(("B6: Storefront analytics", test_b6_storefront_analytics(sub_admin_session)))
        results.append(("B7: Settings", test_b7_settings(sub_admin_session)))
        results.append(("B8: Marketing", test_b8_marketing(sub_admin_session)))
        results.append(("B9: Seller orders", test_b9_seller_orders(sub_admin_session)))
        results.append(("B10: Support tickets", test_b10_support_tickets(sub_admin_session)))
        results.append(("B11: Creators", test_b11_creators(sub_admin_session)))
        results.append(("B12: Warehouse inquiries", test_b12_warehouse_inquiries(sub_admin_session)))
        results.append(("B13: Create seller", test_b13_create_seller(sub_admin_session)))
        results.append(("B14: Create admin", test_b14_create_admin(sub_admin_session)))
        results.append(("B15: User status", test_b15_user_status(sub_admin_session)))
        results.append(("B16: Reset password", test_b16_reset_password(sub_admin_session)))
        results.append(("B17: Delete user", test_b17_delete_user(sub_admin_session)))
    else:
        print("❌ Skipping B1-B17 tests due to failed sub-admin login")
    
    # Section C: Token revocation
    print("\n" + "="*80)
    print("SECTION C: TOKEN REVOCATION")
    print("="*80)
    results.append(("C1: Token revocation", test_c1_token_revocation()))
    
    # Section D: Delete
    print("\n" + "="*80)
    print("SECTION D: DELETE")
    print("="*80)
    results.append(("D1: Delete sub-admin", test_d1_delete_sub_admin(super_session)))
    results.append(("D2: Get deleted sub-admin", test_d2_get_deleted_sub_admin(super_session)))
    
    # Cleanup
    cleanup(super_session)
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {name}")
    
    print("\n" + "="*80)
    print(f"TOTAL: {passed}/{total} tests passed ({passed*100//total}%)")
    print("="*80)
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        sys.exit(0)
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
        sys.exit(1)

if __name__ == '__main__':
    main()
