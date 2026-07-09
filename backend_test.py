#!/usr/bin/env python3
"""
Backend API Testing Script for Procur B2B Marketplace
Focused test: In-app Notifications feature under Marketing
"""
import requests
import sys
import os
import random
import string
from datetime import datetime

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_CREDS = {'username': 'stupidsid', 'password': 'NYE@2022'}
RETAILER_CREDS = {'email': 'demo@procur.in', 'password': 'Demo@2026'}
MANUFACTURER_CREDS = {'email': 'seller@procur.in', 'password': 'Seller@2026'}

# Test state
notification_ids = {}
test_results = []

def log_test(name, passed, details=""):
    """Log test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    test_results.append({'name': name, 'passed': passed, 'details': details})

def random_string(length=8):
    """Generate random string"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))

def login_admin():
    """Login as admin and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_BASE}/admin/auth/login", json=ADMIN_CREDS, timeout=10)
        if resp.status_code == 200:
            log_test("Admin login", True, f"Logged in as {ADMIN_CREDS['username']}")
            return session
        else:
            log_test("Admin login", False, f"Status {resp.status_code}: {resp.text[:200]}")
            return None
    except Exception as e:
        log_test("Admin login", False, f"Exception: {str(e)}")
        return None

def login_retailer():
    """Login as retailer and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_BASE}/auth/login", json=RETAILER_CREDS, timeout=10)
        if resp.status_code == 200:
            log_test("Retailer login", True, f"Logged in as {RETAILER_CREDS['email']}")
            return session
        else:
            log_test("Retailer login", False, f"Status {resp.status_code}: {resp.text[:200]}")
            return None
    except Exception as e:
        log_test("Retailer login", False, f"Exception: {str(e)}")
        return None

def login_manufacturer():
    """Login as manufacturer and return session"""
    session = requests.Session()
    try:
        resp = session.post(f"{API_BASE}/auth/login", json=MANUFACTURER_CREDS, timeout=10)
        if resp.status_code == 200:
            log_test("Manufacturer login", True, f"Logged in as {MANUFACTURER_CREDS['email']}")
            return session
        else:
            log_test("Manufacturer login", False, f"Status {resp.status_code}: {resp.text[:200]}")
            return None
    except Exception as e:
        log_test("Manufacturer login", False, f"Exception: {str(e)}")
        return None

def test_admin_send_notification_retailers(admin_session):
    """Test 1: Send notification to retailers audience"""
    try:
        rand = random_string(6)
        payload = {
            'title': f'Test Retailer Announce-{rand}',
            'message': 'Hi retailers, welcome to Procur!',
            'audience': 'retailers',
            'tone': 'info',
            'ctaLabel': 'Explore',
            'ctaHref': '/retailer/explore'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 201:
            data = resp.json()
            if data.get('ok') and 'notification' in data:
                notif = data['notification']
                if (notif.get('id') and notif.get('title') == payload['title'] and 
                    notif.get('audience') == 'retailers' and notif.get('tone') == 'info' and
                    'deliveredCount' in notif and 'sentAt' in notif and
                    notif.get('ctaLabel') == 'Explore' and notif.get('ctaHref') == '/retailer/explore'):
                    notification_ids['N1'] = notif['id']
                    log_test("Send notification (retailers audience)", True, 
                            f"Created notification {notif['id']}, deliveredCount: {notif.get('deliveredCount')}")
                    return True
                else:
                    log_test("Send notification (retailers audience)", False, 
                            f"Missing or incorrect fields in response: {data}")
                    return False
            else:
                log_test("Send notification (retailers audience)", False, f"Invalid response structure: {data}")
                return False
        else:
            log_test("Send notification (retailers audience)", False, 
                    f"Expected 201, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Send notification (retailers audience)", False, f"Exception: {str(e)}")
        return False

def test_admin_send_notification_manufacturers(admin_session):
    """Test 2: Send notification to manufacturers audience"""
    try:
        rand = random_string(6)
        payload = {
            'title': f'Test Manufacturer Announce-{rand}',
            'message': 'Hi manufacturers, welcome to Procur!',
            'audience': 'manufacturers',
            'tone': 'info',
            'ctaLabel': 'Dashboard',
            'ctaHref': '/seller/dashboard'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 201:
            data = resp.json()
            if data.get('ok') and 'notification' in data:
                notif = data['notification']
                if notif.get('id') and notif.get('audience') == 'manufacturers':
                    notification_ids['N2'] = notif['id']
                    log_test("Send notification (manufacturers audience)", True, 
                            f"Created notification {notif['id']}")
                    return True
                else:
                    log_test("Send notification (manufacturers audience)", False, 
                            f"Missing or incorrect fields: {data}")
                    return False
            else:
                log_test("Send notification (manufacturers audience)", False, f"Invalid response: {data}")
                return False
        else:
            log_test("Send notification (manufacturers audience)", False, 
                    f"Expected 201, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Send notification (manufacturers audience)", False, f"Exception: {str(e)}")
        return False

def test_admin_send_notification_all(admin_session):
    """Test 3: Send notification to everyone (audience: all, tone: promo)"""
    try:
        rand = random_string(6)
        payload = {
            'title': f'Test Promo All-{rand}',
            'message': 'Special offer for all users!',
            'audience': 'all',
            'tone': 'promo',
            'ctaLabel': 'View Offer',
            'ctaHref': '/offers'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 201:
            data = resp.json()
            if data.get('ok') and 'notification' in data:
                notif = data['notification']
                if notif.get('id') and notif.get('audience') == 'all' and notif.get('tone') == 'promo':
                    notification_ids['N3'] = notif['id']
                    log_test("Send notification (audience: all, tone: promo)", True, 
                            f"Created notification {notif['id']}")
                    return True
                else:
                    log_test("Send notification (audience: all, tone: promo)", False, 
                            f"Missing or incorrect fields: {data}")
                    return False
            else:
                log_test("Send notification (audience: all, tone: promo)", False, f"Invalid response: {data}")
                return False
        else:
            log_test("Send notification (audience: all, tone: promo)", False, 
                    f"Expected 201, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Send notification (audience: all, tone: promo)", False, f"Exception: {str(e)}")
        return False

def test_validation_missing_title(admin_session):
    """Test 4a: Validation - Missing title"""
    try:
        payload = {
            'title': '',
            'message': 'Test message',
            'audience': 'retailers',
            'tone': 'info'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            if not data.get('ok') and 'error' in data:
                log_test("Validation - Missing title", True, f"Correctly rejected with error: {data['error']}")
                return True
            else:
                log_test("Validation - Missing title", False, f"400 but no error message: {data}")
                return False
        else:
            log_test("Validation - Missing title", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Validation - Missing title", False, f"Exception: {str(e)}")
        return False

def test_validation_missing_message(admin_session):
    """Test 4b: Validation - Missing message"""
    try:
        payload = {
            'title': 'Test Title',
            'message': '',
            'audience': 'retailers',
            'tone': 'info'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            if not data.get('ok') and 'error' in data:
                log_test("Validation - Missing message", True, f"Correctly rejected with error: {data['error']}")
                return True
            else:
                log_test("Validation - Missing message", False, f"400 but no error message: {data}")
                return False
        else:
            log_test("Validation - Missing message", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Validation - Missing message", False, f"Exception: {str(e)}")
        return False

def test_validation_invalid_audience(admin_session):
    """Test 4c: Validation - Invalid audience"""
    try:
        payload = {
            'title': 'Test Title',
            'message': 'Test message',
            'audience': 'ceo',
            'tone': 'info'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            if not data.get('ok') and 'error' in data:
                log_test("Validation - Invalid audience", True, f"Correctly rejected with error: {data['error']}")
                return True
            else:
                log_test("Validation - Invalid audience", False, f"400 but no error message: {data}")
                return False
        else:
            log_test("Validation - Invalid audience", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Validation - Invalid audience", False, f"Exception: {str(e)}")
        return False

def test_validation_title_too_long(admin_session):
    """Test 4d: Validation - Title over 120 chars"""
    try:
        payload = {
            'title': 'A' * 121,
            'message': 'Test message',
            'audience': 'retailers',
            'tone': 'info'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            if not data.get('ok') and 'error' in data:
                log_test("Validation - Title over 120 chars", True, f"Correctly rejected with error: {data['error']}")
                return True
            else:
                log_test("Validation - Title over 120 chars", False, f"400 but no error message: {data}")
                return False
        else:
            log_test("Validation - Title over 120 chars", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Validation - Title over 120 chars", False, f"Exception: {str(e)}")
        return False

def test_validation_message_too_long(admin_session):
    """Test 4e: Validation - Message over 500 chars"""
    try:
        payload = {
            'title': 'Test Title',
            'message': 'A' * 501,
            'audience': 'retailers',
            'tone': 'info'
        }
        resp = admin_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            if not data.get('ok') and 'error' in data:
                log_test("Validation - Message over 500 chars", True, f"Correctly rejected with error: {data['error']}")
                return True
            else:
                log_test("Validation - Message over 500 chars", False, f"400 but no error message: {data}")
                return False
        else:
            log_test("Validation - Message over 500 chars", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Validation - Message over 500 chars", False, f"Exception: {str(e)}")
        return False

def test_admin_list_notifications(admin_session):
    """Test 5: List all notifications (sorted by sentAt DESC)"""
    try:
        resp = admin_session.get(f"{API_BASE}/admin/marketing/notifications", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok') and 'notifications' in data:
                notifications = data['notifications']
                # Check if N1, N2, N3 are in the list
                ids_in_list = [n.get('id') for n in notifications]
                n1_found = notification_ids.get('N1') in ids_in_list
                n2_found = notification_ids.get('N2') in ids_in_list
                n3_found = notification_ids.get('N3') in ids_in_list
                
                # Check if sorted by sentAt DESC
                sent_at_list = [n.get('sentAt') for n in notifications if n.get('sentAt')]
                is_sorted = sent_at_list == sorted(sent_at_list, reverse=True)
                
                if n1_found and n2_found and n3_found and is_sorted:
                    log_test("List all notifications", True, 
                            f"Found {len(notifications)} notifications, N1/N2/N3 present, sorted by sentAt DESC")
                    return True
                else:
                    log_test("List all notifications", False, 
                            f"N1:{n1_found}, N2:{n2_found}, N3:{n3_found}, sorted:{is_sorted}")
                    return False
            else:
                log_test("List all notifications", False, f"Invalid response structure: {data}")
                return False
        else:
            log_test("List all notifications", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("List all notifications", False, f"Exception: {str(e)}")
        return False

def test_admin_delete_notification(admin_session):
    """Test 6: Delete notification N3"""
    try:
        n3_id = notification_ids.get('N3')
        if not n3_id:
            log_test("Delete notification N3", False, "N3 ID not found in state")
            return False
        
        resp = admin_session.delete(f"{API_BASE}/admin/marketing/notifications/{n3_id}", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                # Verify it's gone
                list_resp = admin_session.get(f"{API_BASE}/admin/marketing/notifications", timeout=10)
                if list_resp.status_code == 200:
                    list_data = list_resp.json()
                    ids_in_list = [n.get('id') for n in list_data.get('notifications', [])]
                    if n3_id not in ids_in_list:
                        log_test("Delete notification N3", True, f"Successfully deleted {n3_id} and verified removal")
                        return True
                    else:
                        log_test("Delete notification N3", False, f"Deleted but still in list")
                        return False
                else:
                    log_test("Delete notification N3", False, f"Deleted but couldn't verify (list failed)")
                    return False
            else:
                log_test("Delete notification N3", False, f"Response not ok: {data}")
                return False
        else:
            log_test("Delete notification N3", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Delete notification N3", False, f"Exception: {str(e)}")
        return False

def test_admin_delete_unknown_id(admin_session):
    """Test 7: Delete unknown notification ID (should return 404)"""
    try:
        fake_id = 'unknown-notification-id-12345'
        resp = admin_session.delete(f"{API_BASE}/admin/marketing/notifications/{fake_id}", timeout=10)
        
        if resp.status_code == 404:
            data = resp.json()
            if not data.get('ok') and 'error' in data:
                log_test("Delete unknown notification ID", True, f"Correctly returned 404 with error: {data['error']}")
                return True
            else:
                log_test("Delete unknown notification ID", False, f"404 but no error message: {data}")
                return False
        else:
            log_test("Delete unknown notification ID", False, 
                    f"Expected 404, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Delete unknown notification ID", False, f"Exception: {str(e)}")
        return False

def test_retailer_feed(retailer_session):
    """Test 8: Retailer feed - should include N1 (retailers), NOT N2 (manufacturers)"""
    try:
        resp = retailer_session.get(f"{API_BASE}/notifications", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok') and 'items' in data and 'unread' in data:
                items = data['items']
                ids_in_feed = [item.get('id') for item in items]
                
                n1_id = notification_ids.get('N1')
                n2_id = notification_ids.get('N2')
                
                n1_found = n1_id in ids_in_feed
                n2_not_found = n2_id not in ids_in_feed
                
                # Check all items have read field
                all_have_read = all('read' in item for item in items)
                
                # Check unread count
                unread_count = data.get('unread')
                actual_unread = sum(1 for item in items if not item.get('read'))
                unread_matches = unread_count == actual_unread
                
                if n1_found and n2_not_found and all_have_read and unread_matches:
                    log_test("Retailer feed - audience filtering", True, 
                            f"N1 (retailers) found, N2 (manufacturers) NOT found, unread count: {unread_count}")
                    return True
                else:
                    log_test("Retailer feed - audience filtering", False, 
                            f"N1:{n1_found}, N2 not found:{n2_not_found}, all have read:{all_have_read}, unread matches:{unread_matches}")
                    return False
            else:
                log_test("Retailer feed - audience filtering", False, f"Invalid response structure: {data}")
                return False
        else:
            log_test("Retailer feed - audience filtering", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Retailer feed - audience filtering", False, f"Exception: {str(e)}")
        return False

def test_manufacturer_feed(manufacturer_session):
    """Test 9: Manufacturer feed - should include N2 (manufacturers), NOT N1 (retailers)"""
    try:
        resp = manufacturer_session.get(f"{API_BASE}/notifications", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok') and 'items' in data and 'unread' in data:
                items = data['items']
                ids_in_feed = [item.get('id') for item in items]
                
                n1_id = notification_ids.get('N1')
                n2_id = notification_ids.get('N2')
                
                n1_not_found = n1_id not in ids_in_feed
                n2_found = n2_id in ids_in_feed
                
                if n1_not_found and n2_found:
                    log_test("Manufacturer feed - audience filtering", True, 
                            f"N2 (manufacturers) found, N1 (retailers) NOT found")
                    return True
                else:
                    log_test("Manufacturer feed - audience filtering", False, 
                            f"N1 not found:{n1_not_found}, N2:{n2_found}")
                    return False
            else:
                log_test("Manufacturer feed - audience filtering", False, f"Invalid response structure: {data}")
                return False
        else:
            log_test("Manufacturer feed - audience filtering", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Manufacturer feed - audience filtering", False, f"Exception: {str(e)}")
        return False

def test_mark_single_read(retailer_session):
    """Test 10: Mark single notification as read"""
    try:
        n1_id = notification_ids.get('N1')
        if not n1_id:
            log_test("Mark single notification as read", False, "N1 ID not found in state")
            return False
        
        # First, get current state
        before_resp = retailer_session.get(f"{API_BASE}/notifications", timeout=10)
        if before_resp.status_code != 200:
            log_test("Mark single notification as read", False, "Failed to get notifications before marking read")
            return False
        
        before_data = before_resp.json()
        before_unread = before_data.get('unread', 0)
        
        # Mark as read
        resp = retailer_session.post(f"{API_BASE}/notifications/{n1_id}/read", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                # Verify it's marked as read
                after_resp = retailer_session.get(f"{API_BASE}/notifications", timeout=10)
                if after_resp.status_code == 200:
                    after_data = after_resp.json()
                    items = after_data.get('items', [])
                    n1_item = next((item for item in items if item.get('id') == n1_id), None)
                    
                    if n1_item and n1_item.get('read') == True:
                        after_unread = after_data.get('unread', 0)
                        unread_decreased = after_unread < before_unread
                        log_test("Mark single notification as read", True, 
                                f"N1 marked as read, unread count: {before_unread} → {after_unread}")
                        return True
                    else:
                        log_test("Mark single notification as read", False, 
                                f"N1 not marked as read or not found in feed")
                        return False
                else:
                    log_test("Mark single notification as read", False, "Failed to verify after marking read")
                    return False
            else:
                log_test("Mark single notification as read", False, f"Response not ok: {data}")
                return False
        else:
            log_test("Mark single notification as read", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Mark single notification as read", False, f"Exception: {str(e)}")
        return False

def test_mark_all_read(retailer_session):
    """Test 11: Mark all notifications as read"""
    try:
        resp = retailer_session.post(f"{API_BASE}/notifications/read-all", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('ok'):
                # Verify unread count is 0
                after_resp = retailer_session.get(f"{API_BASE}/notifications", timeout=10)
                if after_resp.status_code == 200:
                    after_data = after_resp.json()
                    unread_count = after_data.get('unread', -1)
                    
                    if unread_count == 0:
                        log_test("Mark all notifications as read", True, f"All marked as read, unread count: {unread_count}")
                        return True
                    else:
                        log_test("Mark all notifications as read", False, f"Unread count not 0: {unread_count}")
                        return False
                else:
                    log_test("Mark all notifications as read", False, "Failed to verify after marking all read")
                    return False
            else:
                log_test("Mark all notifications as read", False, f"Response not ok: {data}")
                return False
        else:
            log_test("Mark all notifications as read", False, 
                    f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Mark all notifications as read", False, f"Exception: {str(e)}")
        return False

def test_auth_unauthenticated_feed():
    """Test 12a: Unauthenticated GET /api/notifications should return 401"""
    try:
        session = requests.Session()  # No login
        resp = session.get(f"{API_BASE}/notifications", timeout=10)
        
        if resp.status_code == 401:
            log_test("Auth - Unauthenticated feed access", True, "Correctly returned 401")
            return True
        else:
            log_test("Auth - Unauthenticated feed access", False, 
                    f"Expected 401, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Auth - Unauthenticated feed access", False, f"Exception: {str(e)}")
        return False

def test_auth_retailer_admin_send(retailer_session):
    """Test 12b: Retailer trying admin send should return 403"""
    try:
        payload = {
            'title': 'Test',
            'message': 'Test message',
            'audience': 'retailers',
            'tone': 'info'
        }
        resp = retailer_session.post(f"{API_BASE}/admin/marketing/notifications", json=payload, timeout=10)
        
        if resp.status_code == 403:
            log_test("Auth - Retailer trying admin send", True, "Correctly returned 403")
            return True
        else:
            log_test("Auth - Retailer trying admin send", False, 
                    f"Expected 403, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Auth - Retailer trying admin send", False, f"Exception: {str(e)}")
        return False

def test_auth_manufacturer_admin_list(manufacturer_session):
    """Test 12c: Manufacturer trying admin list should return 403"""
    try:
        resp = manufacturer_session.get(f"{API_BASE}/admin/marketing/notifications", timeout=10)
        
        if resp.status_code == 403:
            log_test("Auth - Manufacturer trying admin list", True, "Correctly returned 403")
            return True
        else:
            log_test("Auth - Manufacturer trying admin list", False, 
                    f"Expected 403, got {resp.status_code}: {resp.text[:200]}")
            return False
    except Exception as e:
        log_test("Auth - Manufacturer trying admin list", False, f"Exception: {str(e)}")
        return False

def main():
    """Main test runner"""
    print("=" * 80)
    print("BACKEND API TESTING - IN-APP NOTIFICATIONS FEATURE")
    print("=" * 80)
    print(f"Base URL: {API_BASE}")
    print(f"Test started at: {datetime.now().isoformat()}")
    print("=" * 80)
    print()
    
    # Login sessions
    print("🔐 Setting up test sessions...")
    admin_session = login_admin()
    retailer_session = login_retailer()
    manufacturer_session = login_manufacturer()
    print()
    
    if not admin_session:
        print("❌ CRITICAL: Admin login failed. Cannot proceed with admin tests.")
        sys.exit(1)
    
    if not retailer_session:
        print("❌ CRITICAL: Retailer login failed. Cannot proceed with retailer tests.")
        sys.exit(1)
    
    if not manufacturer_session:
        print("❌ CRITICAL: Manufacturer login failed. Cannot proceed with manufacturer tests.")
        sys.exit(1)
    
    print("=" * 80)
    print("📤 ADMIN ENDPOINTS - SEND NOTIFICATIONS")
    print("=" * 80)
    test_admin_send_notification_retailers(admin_session)
    test_admin_send_notification_manufacturers(admin_session)
    test_admin_send_notification_all(admin_session)
    print()
    
    print("=" * 80)
    print("✅ ADMIN ENDPOINTS - VALIDATION ERRORS")
    print("=" * 80)
    test_validation_missing_title(admin_session)
    test_validation_missing_message(admin_session)
    test_validation_invalid_audience(admin_session)
    test_validation_title_too_long(admin_session)
    test_validation_message_too_long(admin_session)
    print()
    
    print("=" * 80)
    print("📋 ADMIN ENDPOINTS - LIST & DELETE")
    print("=" * 80)
    test_admin_list_notifications(admin_session)
    test_admin_delete_notification(admin_session)
    test_admin_delete_unknown_id(admin_session)
    print()
    
    print("=" * 80)
    print("👥 USER ENDPOINTS - AUDIENCE-FILTERED FEED")
    print("=" * 80)
    test_retailer_feed(retailer_session)
    test_manufacturer_feed(manufacturer_session)
    print()
    
    print("=" * 80)
    print("✔️ USER ENDPOINTS - MARK AS READ")
    print("=" * 80)
    test_mark_single_read(retailer_session)
    test_mark_all_read(retailer_session)
    print()
    
    print("=" * 80)
    print("🔒 AUTH BOUNDARIES")
    print("=" * 80)
    test_auth_unauthenticated_feed()
    test_auth_retailer_admin_send(retailer_session)
    test_auth_manufacturer_admin_list(manufacturer_session)
    print()
    
    # Summary
    print("=" * 80)
    print("📊 TEST SUMMARY")
    print("=" * 80)
    total = len(test_results)
    passed = sum(1 for r in test_results if r['passed'])
    failed = total - passed
    
    print(f"Total tests: {total}")
    print(f"Passed: {passed} ✅")
    print(f"Failed: {failed} ❌")
    print(f"Success rate: {(passed/total*100):.1f}%")
    print()
    
    if failed > 0:
        print("Failed tests:")
        for r in test_results:
            if not r['passed']:
                print(f"  ❌ {r['name']}")
                if r['details']:
                    print(f"     {r['details']}")
        print()
    
    print("=" * 80)
    print(f"Test completed at: {datetime.now().isoformat()}")
    print("=" * 80)
    
    sys.exit(0 if failed == 0 else 1)

if __name__ == '__main__':
    main()
