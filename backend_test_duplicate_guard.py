#!/usr/bin/env python3
"""
Backend test for Duplicate-account guard feature.
Tests one email / mobile / GSTIN per account rule.
"""
import os
import sys
import requests
import time
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv('/app/.env')

BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'http://localhost:3000')
MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'your_database_name')

API_BASE = f"{BASE_URL}/api"

print(f"🔧 Test Configuration:")
print(f"   BASE_URL: {BASE_URL}")
print(f"   API_BASE: {API_BASE}")
print(f"   MONGO_URL: {MONGO_URL}")
print(f"   DB_NAME: {DB_NAME}")
print()

# MongoDB client
mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]

def cleanup_test_users():
    """Clean up test users created during testing"""
    try:
        result = db.users.delete_many({
            'email': {'$regex': r'(^dup-test-|^brand-new-|^bad-mob@procur\.test$)'}
        })
        print(f"🧹 Cleaned up {result.deleted_count} test users")
    except Exception as e:
        print(f"⚠️  Cleanup warning: {e}")

def get_demo_user_data():
    """Get demo user mobile and GSTIN from database"""
    try:
        demo_retailer = db.users.find_one({'email': 'demo@procur.in'})
        demo_manufacturer = db.users.find_one({'email': 'seller@procur.in'})
        
        print("📊 Demo User Data:")
        if demo_retailer:
            print(f"   demo@procur.in - mobile: {demo_retailer.get('mobile', 'NOT SET')}, gstin: {demo_retailer.get('gstin', 'NOT SET')}")
        if demo_manufacturer:
            print(f"   seller@procur.in - mobile: {demo_manufacturer.get('mobile', 'NOT SET')}, gstin: {demo_manufacturer.get('gstin', 'NOT SET')}")
        print()
        
        return {
            'retailer_mobile': demo_retailer.get('mobile') if demo_retailer else None,
            'retailer_gstin': demo_retailer.get('gstin') if demo_retailer else None,
            'manufacturer_mobile': demo_manufacturer.get('mobile') if demo_manufacturer else None,
            'manufacturer_gstin': demo_manufacturer.get('gstin') if demo_manufacturer else None,
        }
    except Exception as e:
        print(f"❌ Error fetching demo user data: {e}")
        return {}

def test_register_email_duplicate():
    """Test 1: Register with duplicate email"""
    print("\n" + "="*80)
    print("TEST 1: POST /api/auth/register - Email Duplicate")
    print("="*80)
    
    try:
        response = requests.post(
            f"{API_BASE}/auth/register",
            json={
                'email': 'demo@procur.in',
                'password': 'AnyStrong@1',
                'name': 'Test User',
                'role': 'retailer'
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        data = response.json()
        
        # Assertions
        assert response.status_code == 409, f"Expected 409, got {response.status_code}"
        assert data.get('ok') == False, "Expected ok: false"
        assert data.get('code') == 'EMAIL_EXISTS', f"Expected code: EMAIL_EXISTS, got {data.get('code')}"
        assert 'Duplicate account found' in data.get('error', ''), "Expected 'Duplicate account found' in error message"
        
        print("✅ TEST 1 PASSED: Email duplicate correctly rejected with 409 EMAIL_EXISTS")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 1 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 1 ERROR: {e}")
        return False

def test_register_mobile_duplicate():
    """Test 2: Register with duplicate mobile (various formats)"""
    print("\n" + "="*80)
    print("TEST 2: POST /api/auth/register - Mobile Duplicate")
    print("="*80)
    
    test_mobile = '9812345678'
    
    try:
        # Step 1: Create first user with mobile
        print("\n📝 Step 2a: Create first user with mobile 9812345678")
        response1 = requests.post(
            f"{API_BASE}/auth/register",
            json={
                'email': 'dup-test-1@procur.test',
                'password': 'DupTest@1',
                'name': 'Dup Test 1',
                'role': 'retailer',
                'mobile': test_mobile
            }
        )
        
        print(f"Status: {response1.status_code}")
        print(f"Response: {response1.json()}")
        
        assert response1.status_code == 200, f"Expected 200, got {response1.status_code}"
        print("✅ First user created successfully")
        
        # Step 2: Try to create second user with same mobile (same format)
        print("\n📝 Step 2b: Try to create second user with same mobile (9812345678)")
        response2 = requests.post(
            f"{API_BASE}/auth/register",
            json={
                'email': 'dup-test-2@procur.test',
                'password': 'DupTest@2',
                'name': 'Dup Test 2',
                'role': 'retailer',
                'mobile': test_mobile
            }
        )
        
        print(f"Status: {response2.status_code}")
        print(f"Response: {response2.json()}")
        
        data2 = response2.json()
        assert response2.status_code == 409, f"Expected 409, got {response2.status_code}"
        assert data2.get('code') == 'MOBILE_EXISTS', f"Expected MOBILE_EXISTS, got {data2.get('code')}"
        assert 'Duplicate account found' in data2.get('error', ''), "Expected 'Duplicate account found' in error"
        print("✅ Duplicate mobile (same format) correctly rejected")
        
        # Step 3: Try with +91 prefix
        print("\n📝 Step 2c: Try with +91 prefix (+919812345678)")
        response3 = requests.post(
            f"{API_BASE}/auth/register",
            json={
                'email': 'dup-test-3@procur.test',
                'password': 'DupTest@3',
                'name': 'Dup Test 3',
                'role': 'retailer',
                'mobile': f'+91{test_mobile}'
            }
        )
        
        print(f"Status: {response3.status_code}")
        print(f"Response: {response3.json()}")
        
        data3 = response3.json()
        assert response3.status_code == 409, f"Expected 409, got {response3.status_code}"
        assert data3.get('code') == 'MOBILE_EXISTS', f"Expected MOBILE_EXISTS, got {data3.get('code')}"
        assert 'Duplicate account found' in data3.get('error', ''), "Expected 'Duplicate account found' in error"
        print("✅ Duplicate mobile (+91 prefix) correctly rejected")
        
        # Step 4: Try with 91 prefix (no +)
        print("\n📝 Step 2d: Try with 91 prefix (919812345678)")
        response4 = requests.post(
            f"{API_BASE}/auth/register",
            json={
                'email': 'dup-test-4@procur.test',
                'password': 'DupTest@4',
                'name': 'Dup Test 4',
                'role': 'retailer',
                'mobile': f'91{test_mobile}'
            }
        )
        
        print(f"Status: {response4.status_code}")
        print(f"Response: {response4.json()}")
        
        data4 = response4.json()
        assert response4.status_code == 409, f"Expected 409, got {response4.status_code}"
        assert data4.get('code') == 'MOBILE_EXISTS', f"Expected MOBILE_EXISTS, got {data4.get('code')}"
        print("✅ Duplicate mobile (91 prefix) correctly rejected")
        
        print("\n✅ TEST 2 PASSED: Mobile normalization and duplicate detection working correctly")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 2 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 2 ERROR: {e}")
        return False

def test_invalid_mobile_format():
    """Test 3: Invalid mobile format"""
    print("\n" + "="*80)
    print("TEST 3: POST /api/auth/register - Invalid Mobile Format")
    print("="*80)
    
    try:
        response = requests.post(
            f"{API_BASE}/auth/register",
            json={
                'email': 'bad-mob@procur.test',
                'password': 'BadMob@1',
                'name': 'Bad Mobile',
                'role': 'retailer',
                'mobile': '12345'  # Invalid: starts with 1, too short
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        data = response.json()
        assert response.status_code == 400, f"Expected 400, got {response.status_code}"
        assert data.get('code') == 'INVALID_MOBILE', f"Expected INVALID_MOBILE, got {data.get('code')}"
        
        print("✅ TEST 3 PASSED: Invalid mobile format correctly rejected with 400 INVALID_MOBILE")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 3 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 3 ERROR: {e}")
        return False

def test_verify_gst_duplicate():
    """Test 4: Verify GST with duplicate GSTIN"""
    print("\n" + "="*80)
    print("TEST 4: POST /api/onboarding/verify-gst - GSTIN Duplicate")
    print("="*80)
    
    try:
        # First, create a user with a known GSTIN via finalize
        test_gstin = '27AAAPL1234C1ZV'
        ts = int(time.time())
        
        print(f"\n📝 Step 4a: Create user with GSTIN {test_gstin}")
        response1 = requests.post(
            f"{API_BASE}/onboarding/finalize",
            json={
                'role': 'manufacturer',
                'password': 'Strong@2026',
                'info': {
                    'email': f'gstin-test-{ts}@procur.test',
                    'businessName': 'GSTIN Test Co',
                    'ownerName': 'GSTIN Owner',
                    'mobile': '9700000001',
                    'gst': test_gstin,
                    'gstVerified': True,
                    'mobileVerified': True
                }
            }
        )
        
        print(f"Status: {response1.status_code}")
        print(f"Response: {response1.json()}")
        
        if response1.status_code != 200:
            print(f"⚠️  Could not create test user with GSTIN. Trying with existing demo manufacturer GSTIN...")
            demo_data = get_demo_user_data()
            test_gstin = demo_data.get('manufacturer_gstin')
            if not test_gstin:
                print("⚠️  No demo manufacturer GSTIN found. Skipping GSTIN duplicate test.")
                return None
        else:
            print("✅ Test user with GSTIN created successfully")
        
        # Now try to verify the same GSTIN (this will call IDfy API - expensive!)
        # According to instructions, we should test the duplicate branch without hitting IDfy
        # So let's test via finalize instead
        print(f"\n📝 Step 4b: Try to create another user with same GSTIN via finalize")
        response2 = requests.post(
            f"{API_BASE}/onboarding/finalize",
            json={
                'role': 'manufacturer',
                'password': 'Strong@2026',
                'info': {
                    'email': f'gstin-dup-{ts}@procur.test',
                    'businessName': 'GSTIN Duplicate Test',
                    'ownerName': 'Dup Owner',
                    'mobile': '9700000002',
                    'gst': test_gstin,
                    'gstVerified': True,
                    'mobileVerified': True
                }
            }
        )
        
        print(f"Status: {response2.status_code}")
        print(f"Response: {response2.json()}")
        
        data2 = response2.json()
        assert response2.status_code == 409, f"Expected 409, got {response2.status_code}"
        assert data2.get('code') == 'GSTIN_EXISTS', f"Expected GSTIN_EXISTS, got {data2.get('code')}"
        assert 'Duplicate account found' in data2.get('error', ''), "Expected 'Duplicate account found' in error"
        
        print("✅ TEST 4 PASSED: GSTIN duplicate correctly rejected with 409 GSTIN_EXISTS")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 4 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 4 ERROR: {e}")
        return False

def test_verify_otp_duplicate():
    """Test 5: Verify OTP with duplicate mobile"""
    print("\n" + "="*80)
    print("TEST 5: POST /api/onboarding/verify-otp - Mobile Duplicate")
    print("="*80)
    
    try:
        # Use the mobile from the user created in test 2
        test_mobile = '9812345678'
        
        # Step 1: Send OTP
        print(f"\n📝 Step 5a: Send OTP to {test_mobile}")
        response1 = requests.post(
            f"{API_BASE}/onboarding/send-otp",
            json={'mobile': test_mobile}
        )
        
        print(f"Status: {response1.status_code}")
        print(f"Response: {response1.json()}")
        
        assert response1.status_code == 200, f"Expected 200, got {response1.status_code}"
        
        # Step 2: Get OTP from database
        print(f"\n📝 Step 5b: Retrieve OTP from database")
        otp_doc = db.otp_sessions.find_one(
            {'phone': f'+91{test_mobile}'},
            sort=[('createdAt', -1)]
        )
        
        if not otp_doc:
            print("⚠️  No OTP found in database. Skipping verify-otp duplicate test.")
            return None
        
        otp_code = otp_doc.get('code')
        print(f"OTP Code: {otp_code}")
        
        # Step 3: Verify OTP (should detect duplicate)
        print(f"\n📝 Step 5c: Verify OTP (should detect duplicate mobile)")
        response2 = requests.post(
            f"{API_BASE}/onboarding/verify-otp",
            json={
                'mobile': test_mobile,
                'otp': otp_code
            }
        )
        
        print(f"Status: {response2.status_code}")
        print(f"Response: {response2.json()}")
        
        data2 = response2.json()
        assert response2.status_code == 409, f"Expected 409, got {response2.status_code}"
        assert data2.get('code') == 'MOBILE_EXISTS', f"Expected MOBILE_EXISTS, got {data2.get('code')}"
        assert data2.get('verified') == True, "Expected verified: true (OTP was valid)"
        assert 'Duplicate account found' in data2.get('error', ''), "Expected 'Duplicate account found' in error"
        
        print("✅ TEST 5 PASSED: Mobile duplicate in verify-otp correctly rejected with 409 MOBILE_EXISTS")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 5 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 5 ERROR: {e}")
        return False

def test_finalize_duplicates():
    """Test 6: Finalize with email/mobile/GSTIN duplicates"""
    print("\n" + "="*80)
    print("TEST 6: POST /api/onboarding/finalize - Email/Mobile/GSTIN Duplicates")
    print("="*80)
    
    results = []
    
    # Test 6a: Email duplicate
    print("\n📝 Test 6a: Finalize with duplicate email")
    try:
        response = requests.post(
            f"{API_BASE}/onboarding/finalize",
            json={
                'role': 'retailer',
                'password': 'Strong@2026',
                'info': {
                    'email': 'demo@procur.in',
                    'businessName': 'Test Store',
                    'ownerName': 'Test Owner',
                    'mobile': '9700000099',
                    'mobileVerified': True
                }
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        data = response.json()
        assert response.status_code == 409, f"Expected 409, got {response.status_code}"
        assert data.get('code') == 'EMAIL_EXISTS', f"Expected EMAIL_EXISTS, got {data.get('code')}"
        assert 'Duplicate account found' in data.get('error', ''), "Expected 'Duplicate account found' in error"
        print("✅ Test 6a PASSED: Email duplicate in finalize correctly rejected")
        results.append(True)
    except AssertionError as e:
        print(f"❌ Test 6a FAILED: {e}")
        results.append(False)
    except Exception as e:
        print(f"❌ Test 6a ERROR: {e}")
        results.append(False)
    
    # Test 6b: Mobile duplicate
    print("\n📝 Test 6b: Finalize with duplicate mobile")
    try:
        ts = int(time.time())
        response = requests.post(
            f"{API_BASE}/onboarding/finalize",
            json={
                'role': 'retailer',
                'password': 'Strong@2026',
                'info': {
                    'email': f'mobile-dup-{ts}@procur.test',
                    'businessName': 'Test Store',
                    'ownerName': 'Test Owner',
                    'mobile': '9812345678',  # From test 2
                    'mobileVerified': True
                }
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        data = response.json()
        assert response.status_code == 409, f"Expected 409, got {response.status_code}"
        assert data.get('code') == 'MOBILE_EXISTS', f"Expected MOBILE_EXISTS, got {data.get('code')}"
        assert 'Duplicate account found' in data.get('error', ''), "Expected 'Duplicate account found' in error"
        print("✅ Test 6b PASSED: Mobile duplicate in finalize correctly rejected")
        results.append(True)
    except AssertionError as e:
        print(f"❌ Test 6b FAILED: {e}")
        results.append(False)
    except Exception as e:
        print(f"❌ Test 6b ERROR: {e}")
        results.append(False)
    
    # Test 6c: GSTIN duplicate
    print("\n📝 Test 6c: Finalize with duplicate GSTIN")
    try:
        ts = int(time.time())
        response = requests.post(
            f"{API_BASE}/onboarding/finalize",
            json={
                'role': 'manufacturer',
                'password': 'Strong@2026',
                'info': {
                    'email': f'gstin-dup2-{ts}@procur.test',
                    'businessName': 'Test Manufacturer',
                    'ownerName': 'Test Owner',
                    'mobile': '9700000098',
                    'gst': '27AAAPL1234C1ZV',  # From test 4
                    'gstVerified': True,
                    'mobileVerified': True
                }
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        data = response.json()
        assert response.status_code == 409, f"Expected 409, got {response.status_code}"
        assert data.get('code') == 'GSTIN_EXISTS', f"Expected GSTIN_EXISTS, got {data.get('code')}"
        assert 'Duplicate account found' in data.get('error', ''), "Expected 'Duplicate account found' in error"
        print("✅ Test 6c PASSED: GSTIN duplicate in finalize correctly rejected")
        results.append(True)
    except AssertionError as e:
        print(f"❌ Test 6c FAILED: {e}")
        results.append(False)
    except Exception as e:
        print(f"❌ Test 6c ERROR: {e}")
        results.append(False)
    
    if all(results):
        print("\n✅ TEST 6 PASSED: All finalize duplicate checks working correctly")
        return True
    else:
        print(f"\n❌ TEST 6 FAILED: {results.count(False)} sub-tests failed")
        return False

def test_happy_path():
    """Test 7: Happy path - brand new user"""
    print("\n" + "="*80)
    print("TEST 7: POST /api/onboarding/finalize - Happy Path (New User)")
    print("="*80)
    
    try:
        ts = int(time.time())
        email = f'brand-new-{ts}@procur.test'
        mobile = '9899999999'
        gstin = '29ABCDE1234F1Z5'
        
        print(f"\n📝 Creating brand new user:")
        print(f"   Email: {email}")
        print(f"   Mobile: {mobile}")
        print(f"   GSTIN: {gstin}")
        
        response = requests.post(
            f"{API_BASE}/onboarding/finalize",
            json={
                'role': 'retailer',
                'password': 'Strong@2026',
                'info': {
                    'email': email,
                    'businessName': 'Brand New Store',
                    'ownerName': 'BN Owner',
                    'mobile': mobile,
                    'gst': gstin,
                    'gstVerified': True,
                    'mobileVerified': True
                }
            }
        )
        
        print(f"Status: {response.status_code}")
        print(f"Response: {response.json()}")
        
        data = response.json()
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        assert data.get('ok') == True, "Expected ok: true"
        assert 'user' in data, "Expected user object in response"
        assert 'redirect' in data, "Expected redirect field in response"
        
        # Verify in database
        print(f"\n📝 Verifying user in database...")
        user = db.users.find_one({'email': email})
        assert user is not None, "User not found in database"
        assert user.get('mobile') == f'+91{mobile}', f"Expected mobile +91{mobile}, got {user.get('mobile')}"
        assert user.get('gstin') == gstin.upper(), f"Expected GSTIN {gstin.upper()}, got {user.get('gstin')}"
        assert user.get('onboardingCompleted') == True, "Expected onboardingCompleted: true"
        
        print(f"✅ User verified in database:")
        print(f"   Mobile: {user.get('mobile')} (normalized)")
        print(f"   GSTIN: {user.get('gstin')} (normalized)")
        print(f"   Onboarding: {user.get('onboardingCompleted')}")
        
        print("\n✅ TEST 7 PASSED: Happy path working correctly with proper normalization")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 7 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 7 ERROR: {e}")
        return False

def test_index_sanity():
    """Test 8: Index-level sanity check"""
    print("\n" + "="*80)
    print("TEST 8: MongoDB Index Sanity Check")
    print("="*80)
    
    try:
        # Check indexes
        indexes = list(db.users.list_indexes())
        print(f"\n📊 Users collection indexes:")
        
        required_indexes = ['email_1', 'mobile_1', 'gstin_1', 'username_1']
        found_indexes = []
        
        for idx in indexes:
            name = idx.get('name')
            unique = idx.get('unique', False)
            partial = idx.get('partialFilterExpression')
            print(f"   - {name}: unique={unique}, partial={partial is not None}")
            if name in required_indexes:
                found_indexes.append(name)
        
        # Verify all required indexes exist
        for req_idx in required_indexes:
            assert req_idx in found_indexes, f"Required index {req_idx} not found"
        
        print(f"\n✅ All required unique partial indexes found: {', '.join(required_indexes)}")
        
        # Test E11000 error by trying to insert duplicate mobile directly
        print(f"\n📝 Testing E11000 duplicate key error on mobile...")
        try:
            db.users.insert_one({
                'id': 'test-dup-mobile',
                'email': 'test-dup-mobile@test.com',
                'mobile': '+919812345678',  # Duplicate from test 2
                'role': 'retailer',
                'createdAt': time.time()
            })
            print("⚠️  WARNING: Insert succeeded when it should have failed (E11000)")
            # Clean up
            db.users.delete_one({'id': 'test-dup-mobile'})
            return False
        except Exception as e:
            if '11000' in str(e) or 'duplicate' in str(e).lower():
                print(f"✅ E11000 error correctly raised: {str(e)[:100]}...")
            else:
                print(f"⚠️  Unexpected error: {e}")
                return False
        
        print("\n✅ TEST 8 PASSED: MongoDB indexes working correctly")
        return True
        
    except AssertionError as e:
        print(f"❌ TEST 8 FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ TEST 8 ERROR: {e}")
        return False

def main():
    print("\n" + "="*80)
    print("🧪 DUPLICATE-ACCOUNT GUARD BACKEND TESTS")
    print("="*80)
    
    # Get demo user data
    demo_data = get_demo_user_data()
    
    # Run tests
    results = []
    
    results.append(("Email Duplicate (Register)", test_register_email_duplicate()))
    results.append(("Mobile Duplicate (Register)", test_register_mobile_duplicate()))
    results.append(("Invalid Mobile Format", test_invalid_mobile_format()))
    results.append(("GSTIN Duplicate (Finalize)", test_verify_gst_duplicate()))
    results.append(("Mobile Duplicate (Verify OTP)", test_verify_otp_duplicate()))
    results.append(("Finalize Duplicates", test_finalize_duplicates()))
    results.append(("Happy Path", test_happy_path()))
    results.append(("Index Sanity", test_index_sanity()))
    
    # Cleanup
    print("\n" + "="*80)
    print("🧹 CLEANUP")
    print("="*80)
    cleanup_test_users()
    
    # Summary
    print("\n" + "="*80)
    print("📊 TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for _, result in results if result is True)
    failed = sum(1 for _, result in results if result is False)
    skipped = sum(1 for _, result in results if result is None)
    total = len(results)
    
    for name, result in results:
        status = "✅ PASS" if result is True else ("❌ FAIL" if result is False else "⚠️  SKIP")
        print(f"{status}: {name}")
    
    print(f"\nTotal: {total} | Passed: {passed} | Failed: {failed} | Skipped: {skipped}")
    
    if failed > 0:
        print("\n❌ SOME TESTS FAILED")
        sys.exit(1)
    else:
        print("\n✅ ALL TESTS PASSED")
        sys.exit(0)

if __name__ == '__main__':
    main()
