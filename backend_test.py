#!/usr/bin/env python3
"""
Backend tests for Creator Connect registration API + file upload handler
Test scope: 12 tests total
- 6 tests for POST /api/creator/register (public)
- 5 tests for /api/uploads with new `kind` field (retailer session)
- 1 test for GET /creator-connect (sanity)
"""

import requests
import time
import base64
import os
from pymongo import MongoClient

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test credentials
RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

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
        result = db.creators.delete_many({"email": {"$regex": "^creator-test-", "$options": "i"}})
        print(f"🧹 Cleanup: Deleted {result.deleted_count} test creator records")
        client.close()
    except Exception as e:
        print(f"⚠️  Cleanup warning: {e}")

def test_creator_registration():
    """Test A) POST /api/creator/register (6 tests)"""
    print("\n" + "="*80)
    print("TEST GROUP A: POST /api/creator/register (public)")
    print("="*80)
    
    timestamp = int(time.time())
    test_email = f"creator-test-{timestamp}@example.com"
    
    # Test 1: Valid registration
    print("\n[Test 1] POST /api/creator/register with valid body")
    try:
        valid_body = {
            "fullName": "Aarohi Sharma",
            "email": test_email,
            "phone": "9876543210",
            "city": "Bengaluru",
            "state": "Karnataka",
            "dob": "1998-03-14",
            "primaryPlatform": "instagram",
            "profileUrl": "https://instagram.com/aarohi",
            "followers": 12000,
            "monthlyReach": 45000,
            "engagementRate": 4.2,
            "contentLanguage": "English",
            "contentCategory": "instagram_creator",
            "yearsExperience": 3,
            "previousBrands": "Nike, Puma",
            "portfolioWebsite": "https://aarohi.example.com",
            "aboutYou": "Content creator focused on sneakers and streetwear across Bengaluru and Mumbai. Blend of tech reviews and lifestyle vlogs.",
            "confirmAccurate": True,
            "acceptTerms": True
        }
        resp = requests.post(f"{API_BASE}/creator/register", json=valid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 201 and data.get('ok'):
            creator = data.get('creator', {})
            code = creator.get('code', '')
            if creator.get('id') and code and code.startswith('CR-') and len(code) == 9:
                if creator.get('status') == 'pending_review' and creator.get('fullName') == 'Aarohi Sharma':
                    if 'emails' in data and 'creator' in data['emails'] and 'ops' in data['emails']:
                        print(f"✅ PASS: Valid registration created with code {code}")
                        print(f"   Creator: {creator}")
                        print(f"   Emails: creator={data['emails']['creator'].get('ok')}, ops={data['emails']['ops'].get('ok')}")
                    else:
                        print(f"❌ FAIL: Missing emails object in response")
                else:
                    print(f"❌ FAIL: Invalid creator data: {creator}")
            else:
                print(f"❌ FAIL: Invalid code format: {code}")
        else:
            print(f"❌ FAIL: Expected 201 with ok:true, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 2: Duplicate email
    print("\n[Test 2] POST /api/creator/register with SAME email (duplicate)")
    try:
        resp = requests.post(f"{API_BASE}/creator/register", json=valid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 409 and data.get('code') == 'DUPLICATE':
            print(f"✅ PASS: Duplicate email correctly rejected with 409 DUPLICATE")
        else:
            print(f"❌ FAIL: Expected 409 DUPLICATE, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 3: Missing required fields
    print("\n[Test 3] POST /api/creator/register with missing phone and aboutYou")
    try:
        invalid_body = {
            "fullName": "Test User",
            "email": f"creator-test-{timestamp+1}@example.com",
            # phone missing
            "city": "Mumbai",
            "state": "Maharashtra",
            "primaryPlatform": "youtube",
            "profileUrl": "https://youtube.com/test",
            "followers": 5000,
            "contentCategory": "youtube_creator",
            # aboutYou missing
            "confirmAccurate": True,
            "acceptTerms": True
        }
        resp = requests.post(f"{API_BASE}/creator/register", json=invalid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('code') == 'VALIDATION':
            errors = data.get('errors', {})
            if 'phone' in errors and 'aboutYou' in errors:
                print(f"✅ PASS: Missing fields correctly rejected with 400 VALIDATION")
                print(f"   Errors: {errors}")
            else:
                print(f"❌ FAIL: Expected errors for phone and aboutYou, got: {errors}")
        else:
            print(f"❌ FAIL: Expected 400 VALIDATION, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 4: acceptTerms=false
    print("\n[Test 4] POST /api/creator/register with acceptTerms=false")
    try:
        invalid_body = {
            "fullName": "Test User",
            "email": f"creator-test-{timestamp+2}@example.com",
            "phone": "9876543210",
            "city": "Delhi",
            "state": "Delhi",
            "primaryPlatform": "instagram",
            "profileUrl": "https://instagram.com/test",
            "followers": 1000,
            "contentCategory": "instagram_creator",
            "aboutYou": "This is a test description with more than forty characters to pass validation.",
            "confirmAccurate": True,
            "acceptTerms": False  # Invalid
        }
        resp = requests.post(f"{API_BASE}/creator/register", json=invalid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('code') == 'VALIDATION':
            errors = data.get('errors', {})
            if 'acceptTerms' in errors:
                print(f"✅ PASS: acceptTerms=false correctly rejected with 400 VALIDATION")
                print(f"   Error: {errors['acceptTerms']}")
            else:
                print(f"❌ FAIL: Expected error for acceptTerms, got: {errors}")
        else:
            print(f"❌ FAIL: Expected 400 VALIDATION, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 5: Invalid profileUrl
    print("\n[Test 5] POST /api/creator/register with invalid profileUrl")
    try:
        invalid_body = {
            "fullName": "Test User",
            "email": f"creator-test-{timestamp+3}@example.com",
            "phone": "9876543210",
            "city": "Pune",
            "state": "Maharashtra",
            "primaryPlatform": "instagram",
            "profileUrl": "not-a-url",  # Invalid
            "followers": 2000,
            "contentCategory": "instagram_creator",
            "aboutYou": "This is a test description with more than forty characters to pass validation.",
            "confirmAccurate": True,
            "acceptTerms": True
        }
        resp = requests.post(f"{API_BASE}/creator/register", json=invalid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('code') == 'VALIDATION':
            errors = data.get('errors', {})
            if 'profileUrl' in errors:
                print(f"✅ PASS: Invalid profileUrl correctly rejected with 400 VALIDATION")
                print(f"   Error: {errors['profileUrl']}")
            else:
                print(f"❌ FAIL: Expected error for profileUrl, got: {errors}")
        else:
            print(f"❌ FAIL: Expected 400 VALIDATION, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 6: Invalid primaryPlatform
    print("\n[Test 6] POST /api/creator/register with invalid primaryPlatform")
    try:
        invalid_body = {
            "fullName": "Test User",
            "email": f"creator-test-{timestamp+4}@example.com",
            "phone": "9876543210",
            "city": "Chennai",
            "state": "Tamil Nadu",
            "primaryPlatform": "hacker",  # Invalid
            "profileUrl": "https://example.com/test",
            "followers": 3000,
            "contentCategory": "instagram_creator",
            "aboutYou": "This is a test description with more than forty characters to pass validation.",
            "confirmAccurate": True,
            "acceptTerms": True
        }
        resp = requests.post(f"{API_BASE}/creator/register", json=invalid_body)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('code') == 'VALIDATION':
            errors = data.get('errors', {})
            if 'primaryPlatform' in errors:
                print(f"✅ PASS: Invalid primaryPlatform correctly rejected with 400 VALIDATION")
                print(f"   Error: {errors['primaryPlatform']}")
            else:
                print(f"❌ FAIL: Expected error for primaryPlatform, got: {errors}")
        else:
            print(f"❌ FAIL: Expected 400 VALIDATION, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def test_file_uploads():
    """Test B) /api/uploads with new `kind` field (5 tests)"""
    print("\n" + "="*80)
    print("TEST GROUP B: /api/uploads with new `kind` field (retailer session)")
    print("="*80)
    
    session = login_retailer()
    if not session:
        print("❌ Cannot proceed with upload tests - login failed")
        return
    
    # Test 7: Upload without `kind` field (regression - default is 'image')
    print("\n[Test 7] POST /api/uploads without `kind` field (default=image)")
    try:
        # 1x1 PNG base64
        png_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
        png_bytes = base64.b64decode(png_b64)
        
        files = {'files': ('test.png', png_bytes, 'image/png')}
        resp = session.post(f"{API_BASE}/uploads", files=files)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 201 and data.get('ok'):
            files_list = data.get('files', [])
            if files_list and files_list[0].get('contentType') == 'image/png':
                print(f"✅ PASS: Upload without kind field works (default=image)")
                print(f"   File: {files_list[0]}")
            else:
                print(f"❌ FAIL: Expected contentType=image/png, got: {files_list}")
        else:
            print(f"❌ FAIL: Expected 201, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 8: Upload with kind=document + valid PDF
    print("\n[Test 8] POST /api/uploads with kind=document + valid PDF")
    try:
        # Minimal valid PDF
        pdf_content = b"%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\nxref\ntrailer<</Root 1 0 R>>\n%%EOF\n"
        
        files = {'files': ('test.pdf', pdf_content, 'application/pdf')}
        data_form = {'kind': 'document'}
        resp = session.post(f"{API_BASE}/uploads", files=files, data=data_form)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 201 and data.get('ok'):
            files_list = data.get('files', [])
            if files_list and files_list[0].get('contentType') == 'application/pdf':
                pdf_url = files_list[0].get('url', '')
                print(f"✅ PASS: PDF upload with kind=document works")
                print(f"   File: {files_list[0]}")
                
                # Test 11: GET the PDF URL to verify headers
                print("\n[Test 11] GET /api/uploads/{key} for PDF (verify headers)")
                try:
                    # Extract key from URL
                    if pdf_url.startswith('/api/uploads/'):
                        pdf_key = pdf_url.replace('/api/uploads/', '')
                        get_resp = requests.get(f"{API_BASE}/uploads/{pdf_key}")
                        print(f"Status: {get_resp.status_code}")
                        
                        if get_resp.status_code == 200:
                            headers = get_resp.headers
                            ct = headers.get('content-type', '')
                            nosniff = headers.get('x-content-type-options', '')
                            disposition = headers.get('content-disposition', '')
                            csp = headers.get('content-security-policy', '')
                            
                            checks = {
                                'content-type': ct == 'application/pdf',
                                'x-content-type-options': nosniff == 'nosniff',
                                'content-disposition': 'inline' in disposition,
                                'content-security-policy': bool(csp)
                            }
                            
                            if all(checks.values()):
                                print(f"✅ PASS: PDF GET returns correct security headers")
                                print(f"   Headers: content-type={ct}, nosniff={nosniff}, disposition={disposition}, csp={bool(csp)}")
                            else:
                                print(f"❌ FAIL: Missing or incorrect headers: {checks}")
                                print(f"   Headers: {dict(headers)}")
                        else:
                            print(f"❌ FAIL: Expected 200, got {get_resp.status_code}")
                    else:
                        print(f"⚠️  SKIP: PDF URL is not a proxy URL: {pdf_url}")
                except Exception as e:
                    print(f"❌ FAIL: Exception in Test 11: {e}")
            else:
                print(f"❌ FAIL: Expected contentType=application/pdf, got: {files_list}")
        else:
            print(f"❌ FAIL: Expected 201, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 9: Upload with kind=document + PNG bytes named .pdf
    print("\n[Test 9] POST /api/uploads with kind=document + PNG bytes named fake.pdf")
    try:
        png_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
        png_bytes = base64.b64decode(png_b64)
        
        files = {'files': ('fake.pdf', png_bytes, 'application/pdf')}
        data_form = {'kind': 'document'}
        resp = session.post(f"{API_BASE}/uploads", files=files, data=data_form)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('code') == 'UNSAFE_CONTENT':
            print(f"✅ PASS: PNG bytes with .pdf extension correctly rejected")
            print(f"   Error: {data.get('error')}")
        else:
            print(f"❌ FAIL: Expected 400 UNSAFE_CONTENT, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")
    
    # Test 10: Upload with kind=document + HTML file
    print("\n[Test 10] POST /api/uploads with kind=document + HTML file")
    try:
        html_content = b"<html><body>evil</body></html>"
        
        files = {'files': ('evil.html', html_content, 'text/html')}
        data_form = {'kind': 'document'}
        resp = session.post(f"{API_BASE}/uploads", files=files, data=data_form)
        print(f"Status: {resp.status_code}")
        data = resp.json()
        
        if resp.status_code == 400 and data.get('code') == 'UNSAFE_CONTENT':
            print(f"✅ PASS: HTML file correctly rejected")
            print(f"   Error: {data.get('error')}")
        else:
            print(f"❌ FAIL: Expected 400 UNSAFE_CONTENT, got {resp.status_code}: {data}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def test_landing_page():
    """Test C) Sanity check for /creator-connect page"""
    print("\n" + "="*80)
    print("TEST GROUP C: Sanity check")
    print("="*80)
    
    # Test 12: GET /creator-connect
    print("\n[Test 12] GET /creator-connect (plain HTTP)")
    try:
        resp = requests.get(f"{BASE_URL}/creator-connect")
        print(f"Status: {resp.status_code}")
        
        if resp.status_code == 200:
            body = resp.text
            if "Turn your creativity into" in body:
                print(f"✅ PASS: Landing page renders with expected content")
                print(f"   Body length: {len(body)} chars")
            else:
                print(f"❌ FAIL: Expected text 'Turn your creativity into' not found in body")
                print(f"   Body preview: {body[:500]}")
        else:
            print(f"❌ FAIL: Expected 200, got {resp.status_code}")
    except Exception as e:
        print(f"❌ FAIL: Exception: {e}")

def main():
    print("\n" + "="*80)
    print("CREATOR CONNECT BACKEND TESTING")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    
    # Run all test groups
    test_creator_registration()
    test_file_uploads()
    test_landing_page()
    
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
