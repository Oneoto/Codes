#!/usr/bin/env python3
"""
Backend tests for Admin Creator-Management endpoints
Test scope: 
- GET /api/admin/creators (list with filters, counts, search)
- GET /api/admin/creators/{id} (creator detail)
- POST /api/admin/creators/{id}/status (approve/reject/hold)
- Regression: POST /api/creator/register still works
"""

import requests
import time
import os
from pymongo import MongoClient

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
ADMIN_USERNAME = "stupidsid"
ADMIN_PASSWORD = "NYE@2022"
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

def login_admin():
    """Login as admin and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/admin/auth/login", json={
        "username": ADMIN_USERNAME,
        "password": ADMIN_PASSWORD
    })
    if resp.status_code != 200:
        print(f"❌ Admin login failed: {resp.status_code} {resp.text}")
        return None
    print(f"✅ Admin login successful")
    return session

def login_retailer():
    """Login as retailer and return session"""
    session = requests.Session()
    resp = session.post(f"{API_BASE}/auth/login", json={
        "email": RETAILER_EMAIL,
        "password": RETAILER_PASSWORD
    })
    if resp.status_code != 200:
        print(f"❌ Retailer login failed: {resp.status_code} {resp.text}")
        return None
    print(f"✅ Retailer login successful")
    return session

def cleanup_test_creators():
    """Delete test creator records from MongoDB"""
    try:
        mongo_url = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
        db_name = os.getenv('DB_NAME', 'your_database_name')
        client = MongoClient(mongo_url)
        db = client[db_name]
        result = db.creators.delete_many({"email": {"$regex": "^test-admin-creator-", "$options": "i"}})
        print(f"🧹 Cleanup: Deleted {result.deleted_count} test creator records")
        client.close()
    except Exception as e:
        print(f"⚠️  Cleanup warning: {e}")

def create_test_creator():
    """Create a test creator via public endpoint and return creator ID"""
    timestamp = int(time.time())
    test_email = f"test-admin-creator-{timestamp}@example.com"
    
    print(f"\n📝 Creating test creator with email: {test_email}")
    
    valid_body = {
        "fullName": "Test Admin Creator",
        "email": test_email,
        "phone": "9876543210",
        "city": "Mumbai",
        "state": "Maharashtra",
        "primaryPlatform": "instagram",
        "profileUrl": "https://instagram.com/testcreator",
        "followers": 12000,
        "monthlyReach": 40000,
        "engagementRate": 4.5,
        "contentLanguage": "English",
        "contentCategory": "fashion_influencer",
        "yearsExperience": 2,
        "aboutYou": "I am a test creator profile made just for automated backend testing of admin endpoints in the Creator Connect flow.",
        "confirmAccurate": True,
        "acceptTerms": True
    }
    
    try:
        resp = requests.post(f"{API_BASE}/creator/register", json=valid_body)
        if resp.status_code == 201:
            data = resp.json()
            creator = data.get('creator', {})
            creator_id = creator.get('id')
            creator_code = creator.get('code')
            print(f"✅ Test creator created: ID={creator_id}, Code={creator_code}")
            return creator_id, creator_code, test_email
        else:
            print(f"❌ Failed to create test creator: {resp.status_code} {resp.text}")
            return None, None, None
    except Exception as e:
        print(f"❌ Exception creating test creator: {e}")
        return None, None, None

def test_auth_guards():
    """Test authentication and authorization guards"""
    print("\n" + "="*80)
    print("TEST GROUP A: Authentication & Authorization Guards")
    print("="*80)
    
    # Create a test creator first
    creator_id, creator_code, _ = create_test_creator()
    if not creator_id:
        print("❌ Cannot proceed - failed to create test creator")
        return None
    
    # Test 1: Unauthenticated access to GET /api/admin/creators
    print("\n[Test 1] GET /api/admin/creators (unauthenticated)")
    try:
        resp = requests.get(f"{API_BASE}/admin/creators")
        print(f"Status: {resp.status_code}")
        
        if resp.status_code in [401, 403]:
            print(f"✅ PASS: Unauthenticated request correctly rejected with {resp.status_code}")
        else:
            print(f"❌ FAIL: Expected 401/403, got {resp.status_code}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 2: Retailer access to GET /api/admin/creators
    print("\n[Test 2] GET /api/admin/creators (retailer role)")
    try:
        retailer_session = login_retailer()
        if retailer_session:
            resp = retailer_session.get(f"{API_BASE}/admin/creators")
            print(f"Status: {resp.status_code}")
            
            if resp.status_code == 403:
                print(f"✅ PASS: Retailer correctly rejected with 403")
            else:
                print(f"❌ FAIL: Expected 403, got {resp.status_code}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 3: Unauthenticated access to GET /api/admin/creators/{id}
    print("\n[Test 3] GET /api/admin/creators/{id} (unauthenticated)")
    try:
        resp = requests.get(f"{API_BASE}/admin/creators/{creator_id}")
        print(f"Status: {resp.status_code}")
        
        if resp.status_code in [401, 403]:
            print(f"✅ PASS: Unauthenticated request correctly rejected with {resp.status_code}")
        else:
            print(f"❌ FAIL: Expected 401/403, got {resp.status_code}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 4: Retailer access to POST /api/admin/creators/{id}/status
    print("\n[Test 4] POST /api/admin/creators/{id}/status (retailer role)")
    try:
        retailer_session = login_retailer()
        if retailer_session:
            resp = retailer_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
                "status": "approved"
            })
            print(f"Status: {resp.status_code}")
            
            if resp.status_code == 403:
                print(f"✅ PASS: Retailer correctly rejected with 403")
            else:
                print(f"❌ FAIL: Expected 403, got {resp.status_code}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    return creator_id, creator_code

def test_list_and_search(admin_session, creator_id, creator_code):
    """Test GET /api/admin/creators with filters and search"""
    print("\n" + "="*80)
    print("TEST GROUP B: List, Filter, and Search")
    print("="*80)
    
    # Test 5: List all creators
    print("\n[Test 5] GET /api/admin/creators (list all)")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            items = data.get('items', [])
            counts = data.get('counts', {})
            print(f"✅ PASS: List all creators returned {len(items)} items")
            print(f"   Counts: {counts}")
            
            # Verify counts structure
            required_keys = ['all', 'pending_review', 'approved', 'rejected', 'on_hold']
            if all(k in counts for k in required_keys):
                print(f"   ✅ All count keys present")
            else:
                print(f"   ❌ Missing count keys: {[k for k in required_keys if k not in counts]}")
        else:
            print(f"❌ FAIL: Expected 200 with ok:true, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 6: Filter by status=pending_review
    print("\n[Test 6] GET /api/admin/creators?status=pending_review")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators?status=pending_review")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            items = data.get('items', [])
            counts = data.get('counts', {})
            
            # Verify all items have status=pending_review
            all_pending = all(item.get('status') == 'pending_review' for item in items)
            
            if all_pending:
                print(f"✅ PASS: Status filter works, returned {len(items)} pending_review creators")
                print(f"   Counts (should reflect ALL statuses): {counts}")
            else:
                print(f"❌ FAIL: Some items don't have status=pending_review")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 7: Search by creator code
    print(f"\n[Test 7] GET /api/admin/creators?q={creator_code}")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators?q={creator_code}")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            items = data.get('items', [])
            counts = data.get('counts', {})
            
            # Verify our test creator is in the results
            found = any(item.get('code') == creator_code for item in items)
            
            if found:
                print(f"✅ PASS: Search by code works, found test creator")
                print(f"   Counts (should reflect ALL statuses, not filtered): {counts}")
            else:
                print(f"❌ FAIL: Test creator not found in search results")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 8: Search by partial name
    print(f"\n[Test 8] GET /api/admin/creators?q=Test Admin")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators?q=Test Admin")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            items = data.get('items', [])
            
            # Verify search matches name
            found = any('Test Admin' in item.get('fullName', '') for item in items)
            
            if found:
                print(f"✅ PASS: Search by partial name works")
            else:
                print(f"❌ FAIL: No creators found with 'Test Admin' in name")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def test_get_detail(admin_session, creator_id):
    """Test GET /api/admin/creators/{id}"""
    print("\n" + "="*80)
    print("TEST GROUP C: Get Creator Detail")
    print("="*80)
    
    # Test 9: Get creator by ID
    print(f"\n[Test 9] GET /api/admin/creators/{creator_id}")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators/{creator_id}")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            creator = data.get('creator', {})
            
            # Verify required fields
            required_fields = ['id', 'code', 'status', 'fullName', 'email', 'history']
            missing = [f for f in required_fields if f not in creator]
            
            if not missing:
                print(f"✅ PASS: Creator detail returned with all required fields")
                print(f"   Creator: {creator.get('code')} - {creator.get('fullName')} ({creator.get('status')})")
                print(f"   History entries: {len(creator.get('history', []))}")
            else:
                print(f"❌ FAIL: Missing fields: {missing}")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 10: Get non-existent creator
    print(f"\n[Test 10] GET /api/admin/creators/non-existent-id")
    try:
        resp = admin_session.get(f"{API_BASE}/admin/creators/non-existent-id")
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 404:
            print(f"✅ PASS: Non-existent creator correctly returns 404")
        else:
            print(f"❌ FAIL: Expected 404, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def test_status_transitions(admin_session, creator_id):
    """Test POST /api/admin/creators/{id}/status"""
    print("\n" + "="*80)
    print("TEST GROUP D: Status Transitions")
    print("="*80)
    
    # Test 11: Approve creator
    print(f"\n[Test 11] POST /api/admin/creators/{creator_id}/status (approve)")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
            "status": "approved",
            "note": "Great portfolio! Welcome to Procur Creator Connect."
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            creator = data.get('creator', {})
            email = data.get('email', {})
            
            # Verify status changed
            if creator.get('status') == 'approved':
                print(f"✅ PASS: Creator approved successfully")
                print(f"   Status: {creator.get('status')}")
                print(f"   reviewedAt: {creator.get('reviewedAt')}")
                print(f"   reviewedBy: {creator.get('reviewedBy')}")
                print(f"   reviewNote: {creator.get('reviewNote')}")
                
                # Verify history entry
                history = creator.get('history', [])
                last_entry = history[-1] if history else {}
                if last_entry.get('event') == 'status:approved':
                    print(f"   ✅ History entry added: {last_entry.get('event')}")
                else:
                    print(f"   ❌ History entry missing or incorrect: {last_entry}")
                
                # Email may fail due to rate limits or missing Resend key
                print(f"   Email result: {email}")
            else:
                print(f"❌ FAIL: Status not changed to approved: {creator.get('status')}")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 12: Reject creator
    print(f"\n[Test 12] POST /api/admin/creators/{creator_id}/status (reject)")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
            "status": "rejected",
            "note": "Portfolio needs more work. Please reapply in 60 days."
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            creator = data.get('creator', {})
            email = data.get('email', {})
            
            if creator.get('status') == 'rejected':
                print(f"✅ PASS: Creator rejected successfully")
                print(f"   Status: {creator.get('status')}")
                
                # Verify history entry
                history = creator.get('history', [])
                last_entry = history[-1] if history else {}
                if last_entry.get('event') == 'status:rejected':
                    print(f"   ✅ History entry added: {last_entry.get('event')}")
                    print(f"   Note: {last_entry.get('note')}")
                else:
                    print(f"   ❌ History entry missing or incorrect")
                
                print(f"   Email result: {email}")
            else:
                print(f"❌ FAIL: Status not changed to rejected")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 13: Idempotent same-status update (reject again)
    print(f"\n[Test 13] POST /api/admin/creators/{creator_id}/status (reject again - idempotent)")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
            "status": "rejected",
            "note": "Still needs work."
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            creator = data.get('creator', {})
            email = data.get('email', {})
            
            if creator.get('status') == 'rejected':
                print(f"✅ PASS: Idempotent update succeeded")
                
                # Email should be skipped (from === to)
                if email.get('skipped'):
                    print(f"   ✅ Email correctly skipped (idempotent, no status change)")
                else:
                    print(f"   ⚠️  Email not skipped: {email}")
                
                # History should still have a new entry
                history = creator.get('history', [])
                print(f"   History entries: {len(history)}")
            else:
                print(f"❌ FAIL: Status changed unexpectedly")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 14: Put on hold
    print(f"\n[Test 14] POST /api/admin/creators/{creator_id}/status (on_hold)")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
            "status": "on_hold",
            "note": "Waiting for additional verification."
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            creator = data.get('creator', {})
            
            if creator.get('status') == 'on_hold':
                print(f"✅ PASS: Creator put on hold successfully")
                print(f"   Status: {creator.get('status')}")
            else:
                print(f"❌ FAIL: Status not changed to on_hold")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 15: Invalid status
    print(f"\n[Test 15] POST /api/admin/creators/{creator_id}/status (invalid status)")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
            "status": "invalid_status"
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and not data.get('ok'):
            print(f"✅ PASS: Invalid status correctly rejected with 400")
            print(f"   Error: {data.get('error')}")
        else:
            print(f"❌ FAIL: Expected 400, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 16: Update non-existent creator
    print(f"\n[Test 16] POST /api/admin/creators/non-existent-id/status")
    try:
        resp = admin_session.post(f"{API_BASE}/admin/creators/non-existent-id/status", json={
            "status": "approved"
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('error') == 'Creator not found.':
            print(f"✅ PASS: Non-existent creator correctly returns 400 with 'Creator not found.'")
        else:
            print(f"❌ FAIL: Expected 400 with 'Creator not found.', got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 17: Note truncation (>500 chars)
    print(f"\n[Test 17] POST /api/admin/creators/{creator_id}/status (note >500 chars)")
    try:
        long_note = "A" * 600  # 600 characters
        resp = admin_session.post(f"{API_BASE}/admin/creators/{creator_id}/status", json={
            "status": "pending_review",
            "note": long_note
        })
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 200 and data.get('ok'):
            creator = data.get('creator', {})
            history = creator.get('history', [])
            last_entry = history[-1] if history else {}
            note_length = len(last_entry.get('note', ''))
            
            if note_length == 500:
                print(f"✅ PASS: Note correctly truncated to 500 chars")
                print(f"   Note length: {note_length}")
            else:
                print(f"❌ FAIL: Note not truncated correctly, length: {note_length}")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def test_regression():
    """Test that existing POST /api/creator/register still works"""
    print("\n" + "="*80)
    print("TEST GROUP E: Regression - Public Creator Registration")
    print("="*80)
    
    # Test 18: POST /api/creator/register still works
    print(f"\n[Test 18] POST /api/creator/register (regression check)")
    try:
        timestamp = int(time.time())
        test_email = f"test-admin-creator-regression-{timestamp}@example.com"
        
        valid_body = {
            "fullName": "Regression Test Creator",
            "email": test_email,
            "phone": "9876543210",
            "city": "Delhi",
            "state": "Delhi",
            "primaryPlatform": "youtube",
            "profileUrl": "https://youtube.com/testregression",
            "followers": 5000,
            "monthlyReach": 20000,
            "engagementRate": 3.5,
            "contentLanguage": "Hindi",
            "contentCategory": "youtube_creator",
            "yearsExperience": 1,
            "aboutYou": "This is a regression test to ensure the public creator registration endpoint still works after admin endpoints were added.",
            "confirmAccurate": True,
            "acceptTerms": True
        }
        
        resp = requests.post(f"{API_BASE}/creator/register", json=valid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 201 and data.get('ok'):
            creator = data.get('creator', {})
            if creator.get('status') == 'pending_review':
                print(f"✅ PASS: Public creator registration still works")
                print(f"   Creator: {creator.get('code')} - {creator.get('fullName')}")
            else:
                print(f"❌ FAIL: Creator status not pending_review: {creator.get('status')}")
        else:
            print(f"❌ FAIL: Expected 201, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def main():
    print("\n" + "="*80)
    print("ADMIN CREATOR-MANAGEMENT BACKEND TESTING")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    
    # Login as admin
    admin_session = login_admin()
    if not admin_session:
        print("❌ Cannot proceed - admin login failed")
        return
    
    # Run test groups
    creator_id, creator_code = test_auth_guards()
    
    if creator_id:
        test_list_and_search(admin_session, creator_id, creator_code)
        test_get_detail(admin_session, creator_id)
        test_status_transitions(admin_session, creator_id)
    
    test_regression()
    
    # Cleanup
    print("\n" + "="*80)
    print("CLEANUP")
    print("="*80)
    cleanup_test_creators()
    
    print("\n" + "="*80)
    print("TESTING COMPLETE")
    print("="*80)

if __name__ == "__main__":
    main()
