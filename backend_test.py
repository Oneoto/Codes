#!/usr/bin/env python3
"""
Comprehensive backend test for POST /api/community/register endpoint
Optimized to fit within the 6 requests/hour rate limit
"""
import requests
import json
from pymongo import MongoClient

# Configuration
BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"
MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "your_database_name"

def get_db():
    """Get MongoDB database connection"""
    client = MongoClient(MONGO_URL)
    return client[DB_NAME]

def test_community_registration():
    """Test POST /api/community/register endpoint - all scenarios in 6 requests"""
    
    print("\n" + "="*80)
    print("TESTING: POST /api/community/register (Comprehensive)")
    print("="*80)
    
    # Clean up test data
    db = get_db()
    db.community_members.delete_many({"email": {"$regex": "^test.*@community\\.test$"}})
    print("✓ Cleaned up previous test data\n")
    
    test_results = []
    
    # REQUEST 1: Happy path - valid payload
    print("[REQUEST 1/6] Happy path - valid payload")
    try:
        valid_payload = {
            "fullName": "Rajesh Kumar",
            "email": "test1@community.test",
            "phone": "9876543210",
            "city": "Mumbai",
            "state": "Maharashtra",
            "memberType": "Manufacturer",
            "primaryInterest": "Business Connections",
            "experienceStage": "Growing",
            "organisation": "Kumar Footwear Pvt Ltd",
            "website": "https://kumarfootwear.com",
            "message": "Looking forward to connecting with retailers.",
            "consent": True
        }
        
        response = requests.post(f"{BASE_URL}/community/register", json=valid_payload)
        data = response.json()
        
        if response.status_code == 200 and data.get("ok"):
            member = data.get("member", {})
            assert len(member["id"]) == 36, "Invalid UUID"
            assert member["status"] == "new", "Status should be 'new'"
            assert member["consent"] == True, "Consent should be True"
            assert "_id" not in member and "ip" not in member, "PII fields should not be in response"
            
            # Verify MongoDB
            db_doc = db.community_members.find_one({"id": member["id"]})
            assert db_doc is not None, "Document not in MongoDB"
            
            print(f"✅ PASS - Valid payload accepted (ID: {member['id'][:8]}...)")
            test_results.append(("Happy path", "PASS"))
        else:
            print(f"❌ FAIL - Expected 200, got {response.status_code}")
            test_results.append(("Happy path", "FAIL"))
    except Exception as e:
        print(f"❌ FAIL - {e}")
        test_results.append(("Happy path", "FAIL"))
    
    # REQUEST 2: Duplicate email
    print("\n[REQUEST 2/6] Duplicate email within 24h")
    try:
        dup_payload = {
            "fullName": "Another Person",
            "email": "test1@community.test",  # Same email
            "phone": "9123456789",
            "city": "Delhi",
            "state": "Delhi",
            "memberType": "Retailer",
            "primaryInterest": "Retail Growth",
            "consent": True
        }
        
        response = requests.post(f"{BASE_URL}/community/register", json=dup_payload)
        data = response.json()
        
        if response.status_code == 409 and data.get("code") == "DUPLICATE":
            print(f"✅ PASS - Duplicate email rejected with 409 DUPLICATE")
            test_results.append(("Duplicate email", "PASS"))
        else:
            print(f"❌ FAIL - Expected 409 DUPLICATE, got {response.status_code}")
            test_results.append(("Duplicate email", "FAIL"))
    except Exception as e:
        print(f"❌ FAIL - {e}")
        test_results.append(("Duplicate email", "FAIL"))
    
    # REQUEST 3: Duplicate phone
    print("\n[REQUEST 3/6] Duplicate phone within 24h")
    try:
        dup_phone_payload = {
            "fullName": "Yet Another Person",
            "email": "test2@community.test",
            "phone": "9876543210",  # Same phone as request 1
            "city": "Bangalore",
            "state": "Karnataka",
            "memberType": "D2C Brand",
            "primaryInterest": "Marketing",
            "consent": True
        }
        
        response = requests.post(f"{BASE_URL}/community/register", json=dup_phone_payload)
        data = response.json()
        
        if response.status_code == 409 and data.get("code") == "DUPLICATE":
            print(f"✅ PASS - Duplicate phone rejected with 409 DUPLICATE")
            test_results.append(("Duplicate phone", "PASS"))
        else:
            print(f"❌ FAIL - Expected 409 DUPLICATE, got {response.status_code}")
            test_results.append(("Duplicate phone", "FAIL"))
    except Exception as e:
        print(f"❌ FAIL - {e}")
        test_results.append(("Duplicate phone", "FAIL"))
    
    # REQUEST 4: Multiple validation errors (missing fields + invalid enums + invalid phone + no consent)
    print("\n[REQUEST 4/6] Multiple validation errors")
    try:
        invalid_payload = {
            # Missing: fullName, email, city, state
            "phone": "abc123",  # Invalid phone (letters + too short)
            "memberType": "CEO",  # Invalid enum
            "primaryInterest": "Anything",  # Invalid enum
            "experienceStage": "Guru",  # Invalid enum
            "consent": False  # Invalid (must be true)
        }
        
        response = requests.post(f"{BASE_URL}/community/register", json=invalid_payload)
        data = response.json()
        
        if response.status_code == 400 and data.get("code") == "VALIDATION":
            errors = data.get("errors", {})
            checks = [
                ("fullName" in errors, "fullName missing"),
                ("email" in errors, "email missing"),
                ("phone" in errors, "phone invalid"),
                ("city" in errors, "city missing"),
                ("state" in errors, "state missing"),
                ("memberType" in errors, "memberType invalid enum"),
                ("primaryInterest" in errors, "primaryInterest invalid enum"),
                ("consent" in errors, "consent false"),
            ]
            
            passed = all(check[0] for check in checks)
            if passed:
                print(f"✅ PASS - All validation errors detected:")
                for check in checks:
                    print(f"   ✓ {check[1]}: {errors.get(check[1].split()[0], 'N/A')}")
                test_results.append(("Validation errors", "PASS"))
            else:
                print(f"❌ FAIL - Some validations missing:")
                for check in checks:
                    status = "✓" if check[0] else "✗"
                    print(f"   {status} {check[1]}")
                test_results.append(("Validation errors", "FAIL"))
        else:
            print(f"❌ FAIL - Expected 400 VALIDATION, got {response.status_code}")
            test_results.append(("Validation errors", "FAIL"))
    except Exception as e:
        print(f"❌ FAIL - {e}")
        test_results.append(("Validation errors", "FAIL"))
    
    # REQUEST 5: Phone prefix handling (+91 should be stripped)
    print("\n[REQUEST 5/6] Phone prefix handling (+91)")
    try:
        prefix_payload = {
            "fullName": "Prefix Test User",
            "email": "testprefix@community.test",
            "phone": "+919876543214",  # 13 chars with +91
            "city": "Mumbai",
            "state": "Maharashtra",
            "memberType": "Manufacturer",
            "primaryInterest": "Business Connections",
            "consent": True
        }
        
        response = requests.post(f"{BASE_URL}/community/register", json=prefix_payload)
        data = response.json()
        
        if response.status_code == 200 and data.get("ok"):
            member = data.get("member", {})
            if member.get("phone") == "9876543214":
                print(f"✅ PASS - +91 prefix correctly stripped: {member['phone']}")
                test_results.append(("Phone prefix handling", "PASS"))
            else:
                print(f"❌ FAIL - +91 prefix not stripped: {member.get('phone')}")
                test_results.append(("Phone prefix handling", "FAIL"))
        else:
            print(f"❌ FAIL - Expected 200, got {response.status_code}")
            test_results.append(("Phone prefix handling", "FAIL"))
    except Exception as e:
        print(f"❌ FAIL - {e}")
        test_results.append(("Phone prefix handling", "FAIL"))
    
    # REQUEST 6: Verify MongoDB persistence with all fields
    print("\n[REQUEST 6/6] MongoDB persistence verification")
    try:
        # Create one more valid submission to verify persistence
        final_payload = {
            "fullName": "Final Test User",
            "email": "testfinal@community.test",
            "phone": "9876543215",
            "city": "Chennai",
            "state": "Tamil Nadu",
            "memberType": "Logistics Partner",
            "primaryInterest": "Warehousing and Fulfilment",
            "experienceStage": "Established",
            "organisation": "Test Logistics Ltd",
            "website": "https://testlogistics.com",
            "message": "Interested in warehouse partnerships",
            "consent": True
        }
        
        response = requests.post(f"{BASE_URL}/community/register", json=final_payload)
        data = response.json()
        
        if response.status_code == 200 and data.get("ok"):
            member = data.get("member", {})
            db_doc = db.community_members.find_one({"id": member["id"]})
            
            required_fields = [
                "id", "fullName", "email", "phone", "city", "state",
                "memberType", "primaryInterest", "experienceStage",
                "organisation", "website", "message",
                "consent", "consentAt", "status", "source",
                "createdAt", "updatedAt"
            ]
            
            missing = [f for f in required_fields if f not in db_doc]
            
            if not missing:
                print(f"✅ PASS - All required fields present in MongoDB")
                print(f"   Status: {db_doc['status']}, Source: {db_doc['source']}")
                print(f"   Consent: {db_doc['consent']}, ConsentAt: {db_doc['consentAt']}")
                test_results.append(("MongoDB persistence", "PASS"))
            else:
                print(f"❌ FAIL - Missing fields: {missing}")
                test_results.append(("MongoDB persistence", "FAIL"))
        else:
            print(f"❌ FAIL - Expected 200, got {response.status_code}")
            test_results.append(("MongoDB persistence", "FAIL"))
    except Exception as e:
        print(f"❌ FAIL - {e}")
        test_results.append(("MongoDB persistence", "FAIL"))
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY")
    print("="*80)
    
    passed = sum(1 for _, result in test_results if result == "PASS")
    total = len(test_results)
    
    for test_name, result in test_results:
        status = "✅" if result == "PASS" else "❌"
        print(f"{status} {test_name}: {result}")
    
    print(f"\nTotal: {passed}/{total} tests passed ({passed*100//total}%)")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        return True
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
        return False

if __name__ == "__main__":
    try:
        success = test_community_registration()
        exit(0 if success else 1)
    except Exception as e:
        print(f"\n❌ FATAL ERROR: {e}")
        import traceback
        traceback.print_exc()
        exit(1)
