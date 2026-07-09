#!/usr/bin/env python3
"""
Backend API Testing Script for Procur B2B Platform
Focused re-test: Delete User admin endpoint
"""

import requests
import json
import random
import string
from datetime import datetime

# Base URL from environment
BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"

# Test credentials
ADMIN_CREDS = {"username": "stupidsid", "password": "NYE@2022"}
RETAILER_CREDS = {"email": "demo@procur.in", "password": "Demo@2026"}
MANUFACTURER_CREDS = {"email": "seller@procur.in", "password": "Seller@2026"}

def random_string(length=8):
    """Generate random string for unique test data"""
    return ''.join(random.choices(string.ascii_lowercase + string.digits, k=length))

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")
    print()

def test_delete_user_endpoint():
    """
    Focused re-test of the Delete User admin endpoint.
    Covers all 10 scenarios from the review request.
    """
    print("=" * 80)
    print("DELETE USER ADMIN ENDPOINT - FOCUSED RE-TEST")
    print("=" * 80)
    print()

    # Create sessions
    admin_session = requests.Session()
    retailer_session = requests.Session()
    manufacturer_session = requests.Session()
    unauth_session = requests.Session()

    test_results = []

    # ========== SETUP: Admin Login ==========
    print("SETUP: Admin Login")
    try:
        r = admin_session.post(f"{BASE_URL}/admin/auth/login", json=ADMIN_CREDS)
        if r.status_code == 200 and r.json().get("ok"):
            print_test("Admin login", True, f"Logged in as {r.json()['user']['username']}")
            test_results.append(("Admin login", True))
        else:
            print_test("Admin login", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
            test_results.append(("Admin login", False))
            return test_results
    except Exception as e:
        print_test("Admin login", False, f"Exception: {str(e)}")
        test_results.append(("Admin login", False))
        return test_results

    # ========== SCENARIO 1: Create throwaway manufacturer and delete ==========
    print("SCENARIO 1: Create throwaway manufacturer and delete")
    rand_id = random_string(6)
    mfr_email = f"del-mfr-{rand_id}@test.com"
    mfr_data = {
        "email": mfr_email,
        "password": "Test@2026",
        "role": "manufacturer",
        "name": "Del Test Mfr"
    }
    
    try:
        # Create manufacturer
        r = admin_session.post(f"{BASE_URL}/admin/users", json=mfr_data)
        if r.status_code == 201 and r.json().get("ok"):
            mfr_id = r.json()["user"]["id"]
            print_test("Create throwaway manufacturer", True, f"Created user {mfr_id} with email {mfr_email}")
            test_results.append(("Create throwaway manufacturer", True))
        else:
            print_test("Create throwaway manufacturer", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
            test_results.append(("Create throwaway manufacturer", False))
            return test_results
    except Exception as e:
        print_test("Create throwaway manufacturer", False, f"Exception: {str(e)}")
        test_results.append(("Create throwaway manufacturer", False))
        return test_results

    # ========== SCENARIO 2: Delete the manufacturer ==========
    print("SCENARIO 2: Delete the manufacturer just created")
    try:
        r = admin_session.delete(f"{BASE_URL}/admin/users/{mfr_id}")
        data = r.json()
        
        if r.status_code == 200 and data.get("ok"):
            summary = data.get("summary", {})
            expected_role = summary.get("role") == "manufacturer"
            has_products_field = "productsUnpublished" in summary
            has_orders_field = "ordersKept" in summary
            
            if expected_role and has_products_field and has_orders_field:
                print_test("Delete manufacturer", True, 
                          f"Status: 200, Summary: role={summary.get('role')}, productsUnpublished={summary.get('productsUnpublished')}, ordersKept={summary.get('ordersKept')}")
                test_results.append(("Delete manufacturer", True))
            else:
                print_test("Delete manufacturer", False, 
                          f"Missing expected fields. Summary: {summary}")
                test_results.append(("Delete manufacturer", False))
        else:
            print_test("Delete manufacturer", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
            test_results.append(("Delete manufacturer", False))
    except Exception as e:
        print_test("Delete manufacturer", False, f"Exception: {str(e)}")
        test_results.append(("Delete manufacturer", False))

    # ========== SCENARIO 2b: Verify deleted user NOT in list ==========
    print("SCENARIO 2b: Verify deleted user NOT in users list")
    try:
        r = admin_session.get(f"{BASE_URL}/admin/users")
        data = r.json()
        
        if r.status_code == 200 and data.get("ok"):
            users = data.get("users", [])
            deleted_user_in_list = any(u.get("id") == mfr_id for u in users)
            
            if not deleted_user_in_list:
                print_test("Deleted user NOT in list", True, f"User {mfr_id} correctly absent from users list")
                test_results.append(("Deleted user NOT in list", True))
            else:
                print_test("Deleted user NOT in list", False, f"User {mfr_id} still appears in users list")
                test_results.append(("Deleted user NOT in list", False))
        else:
            print_test("Deleted user NOT in list", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
            test_results.append(("Deleted user NOT in list", False))
    except Exception as e:
        print_test("Deleted user NOT in list", False, f"Exception: {str(e)}")
        test_results.append(("Deleted user NOT in list", False))

    # ========== SCENARIO 2c: Verify GET detail returns 404 ==========
    print("SCENARIO 2c: Verify GET /admin/users/{id}/detail returns 404")
    try:
        r = admin_session.get(f"{BASE_URL}/admin/users/{mfr_id}/detail")
        data = r.json()
        
        if r.status_code == 404 and not data.get("ok"):
            error_msg = data.get("error", "")
            if "not found" in error_msg.lower():
                print_test("Deleted user detail 404", True, f"Status: 404, Error: {error_msg}")
                test_results.append(("Deleted user detail 404", True))
            else:
                print_test("Deleted user detail 404", False, f"Got 404 but wrong error: {error_msg}")
                test_results.append(("Deleted user detail 404", False))
        else:
            print_test("Deleted user detail 404", False, f"Status: {r.status_code}, Expected 404")
            test_results.append(("Deleted user detail 404", False))
    except Exception as e:
        print_test("Deleted user detail 404", False, f"Exception: {str(e)}")
        test_results.append(("Deleted user detail 404", False))

    # ========== SCENARIO 3: Login attempt for deleted user must fail ==========
    print("SCENARIO 3: Login attempt for deleted user must fail")
    try:
        deleted_session = requests.Session()
        r = deleted_session.post(f"{BASE_URL}/auth/login", json={"email": mfr_email, "password": "Test@2026"})
        data = r.json()
        
        if r.status_code == 401 and not data.get("ok"):
            print_test("Deleted user login fails", True, f"Status: 401, Login correctly rejected")
            test_results.append(("Deleted user login fails", True))
        else:
            print_test("Deleted user login fails", False, f"Status: {r.status_code}, Expected 401. Body: {r.text[:200]}")
            test_results.append(("Deleted user login fails", False))
    except Exception as e:
        print_test("Deleted user login fails", False, f"Exception: {str(e)}")
        test_results.append(("Deleted user login fails", False))

    # ========== SCENARIO 4: Email can be reused after deletion ==========
    print("SCENARIO 4: Email can be reused after deletion")
    try:
        # Try to create a new user with the same email
        reuse_data = {
            "email": mfr_email,
            "password": "NewPass@2026",
            "role": "manufacturer",
            "name": "Reused Email Mfr"
        }
        r = admin_session.post(f"{BASE_URL}/admin/users", json=reuse_data)
        data = r.json()
        
        if r.status_code == 201 and data.get("ok"):
            new_user_id = data["user"]["id"]
            print_test("Email reuse after deletion", True, f"Status: 201, Created new user {new_user_id} with same email")
            test_results.append(("Email reuse after deletion", True))
            
            # Clean up the reused user
            admin_session.delete(f"{BASE_URL}/admin/users/{new_user_id}")
        else:
            print_test("Email reuse after deletion", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
            test_results.append(("Email reuse after deletion", False))
    except Exception as e:
        print_test("Email reuse after deletion", False, f"Exception: {str(e)}")
        test_results.append(("Email reuse after deletion", False))

    # ========== SCENARIO 5: Create throwaway retailer and delete ==========
    print("SCENARIO 5: Create throwaway retailer and delete")
    rand_id2 = random_string(6)
    retailer_email = f"del-ret-{rand_id2}@test.com"
    retailer_data = {
        "email": retailer_email,
        "password": "Test@2026",
        "role": "retailer",
        "name": "Del Test Retailer"
    }
    
    try:
        # Create retailer
        r = admin_session.post(f"{BASE_URL}/admin/users", json=retailer_data)
        if r.status_code == 201 and r.json().get("ok"):
            retailer_id = r.json()["user"]["id"]
            print(f"   Created retailer {retailer_id} with email {retailer_email}")
            
            # Delete retailer
            r = admin_session.delete(f"{BASE_URL}/admin/users/{retailer_id}")
            data = r.json()
            
            if r.status_code == 200 and data.get("ok"):
                summary = data.get("summary", {})
                expected_role = summary.get("role") == "retailer"
                has_orders_field = "ordersKept" in summary
                
                if expected_role and has_orders_field:
                    print_test("Delete retailer", True, 
                              f"Status: 200, Summary: role={summary.get('role')}, ordersKept={summary.get('ordersKept')}")
                    test_results.append(("Delete retailer", True))
                else:
                    print_test("Delete retailer", False, f"Missing expected fields. Summary: {summary}")
                    test_results.append(("Delete retailer", False))
            else:
                print_test("Delete retailer", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
                test_results.append(("Delete retailer", False))
        else:
            print_test("Delete retailer", False, f"Failed to create retailer. Status: {r.status_code}")
            test_results.append(("Delete retailer", False))
    except Exception as e:
        print_test("Delete retailer", False, f"Exception: {str(e)}")
        test_results.append(("Delete retailer", False))

    # ========== SCENARIO 6: Cannot delete admin ==========
    print("SCENARIO 6: Cannot delete admin user")
    try:
        # Find admin user ID
        r = admin_session.get(f"{BASE_URL}/admin/users?q=stupidsid")
        data = r.json()
        
        if r.status_code == 200 and data.get("ok"):
            users = data.get("users", [])
            admin_user = next((u for u in users if u.get("username") == "stupidsid"), None)
            
            if admin_user:
                admin_id = admin_user["id"]
                print(f"   Found admin user ID: {admin_id}")
                
                # Try to delete admin
                r = admin_session.delete(f"{BASE_URL}/admin/users/{admin_id}")
                data = r.json()
                
                if r.status_code == 400 and not data.get("ok"):
                    error_msg = data.get("error", "")
                    if "admin" in error_msg.lower():
                        print_test("Cannot delete admin", True, f"Status: 400, Error: {error_msg}")
                        test_results.append(("Cannot delete admin", True))
                    else:
                        print_test("Cannot delete admin", False, f"Got 400 but wrong error: {error_msg}")
                        test_results.append(("Cannot delete admin", False))
                else:
                    print_test("Cannot delete admin", False, f"Status: {r.status_code}, Expected 400")
                    test_results.append(("Cannot delete admin", False))
            else:
                print_test("Cannot delete admin", False, "Admin user not found in list")
                test_results.append(("Cannot delete admin", False))
        else:
            print_test("Cannot delete admin", False, f"Failed to get users list. Status: {r.status_code}")
            test_results.append(("Cannot delete admin", False))
    except Exception as e:
        print_test("Cannot delete admin", False, f"Exception: {str(e)}")
        test_results.append(("Cannot delete admin", False))

    # ========== SCENARIO 7: Cannot delete non-existent user ==========
    print("SCENARIO 7: Cannot delete non-existent user")
    try:
        fake_id = "00000000-0000-0000-0000-000000000000"
        r = admin_session.delete(f"{BASE_URL}/admin/users/{fake_id}")
        data = r.json()
        
        if r.status_code == 400 and not data.get("ok"):
            error_msg = data.get("error", "")
            if "not found" in error_msg.lower():
                print_test("Cannot delete non-existent user", True, f"Status: 400, Error: {error_msg}")
                test_results.append(("Cannot delete non-existent user", True))
            else:
                print_test("Cannot delete non-existent user", False, f"Got 400 but wrong error: {error_msg}")
                test_results.append(("Cannot delete non-existent user", False))
        else:
            print_test("Cannot delete non-existent user", False, f"Status: {r.status_code}, Expected 400")
            test_results.append(("Cannot delete non-existent user", False))
    except Exception as e:
        print_test("Cannot delete non-existent user", False, f"Exception: {str(e)}")
        test_results.append(("Cannot delete non-existent user", False))

    # ========== SCENARIO 8: Auth boundaries ==========
    print("SCENARIO 8: Auth boundaries")
    
    # 8a: Unauthenticated
    try:
        r = unauth_session.delete(f"{BASE_URL}/admin/users/{mfr_id}")
        if r.status_code == 403:
            print_test("Delete user - unauthenticated", True, f"Status: 403 (correctly blocked)")
            test_results.append(("Delete user - unauthenticated", True))
        else:
            print_test("Delete user - unauthenticated", False, f"Status: {r.status_code}, Expected 403")
            test_results.append(("Delete user - unauthenticated", False))
    except Exception as e:
        print_test("Delete user - unauthenticated", False, f"Exception: {str(e)}")
        test_results.append(("Delete user - unauthenticated", False))

    # 8b: As retailer
    try:
        r = retailer_session.post(f"{BASE_URL}/auth/login", json=RETAILER_CREDS)
        if r.status_code == 200:
            r = retailer_session.delete(f"{BASE_URL}/admin/users/{mfr_id}")
            if r.status_code == 403:
                print_test("Delete user - as retailer", True, f"Status: 403 (correctly blocked)")
                test_results.append(("Delete user - as retailer", True))
            else:
                print_test("Delete user - as retailer", False, f"Status: {r.status_code}, Expected 403")
                test_results.append(("Delete user - as retailer", False))
        else:
            print_test("Delete user - as retailer", False, "Failed to login as retailer")
            test_results.append(("Delete user - as retailer", False))
    except Exception as e:
        print_test("Delete user - as retailer", False, f"Exception: {str(e)}")
        test_results.append(("Delete user - as retailer", False))

    # 8c: As manufacturer
    try:
        r = manufacturer_session.post(f"{BASE_URL}/auth/login", json=MANUFACTURER_CREDS)
        if r.status_code == 200:
            r = manufacturer_session.delete(f"{BASE_URL}/admin/users/{mfr_id}")
            if r.status_code == 403:
                print_test("Delete user - as manufacturer", True, f"Status: 403 (correctly blocked)")
                test_results.append(("Delete user - as manufacturer", True))
            else:
                print_test("Delete user - as manufacturer", False, f"Status: {r.status_code}, Expected 403")
                test_results.append(("Delete user - as manufacturer", False))
        else:
            print_test("Delete user - as manufacturer", False, "Failed to login as manufacturer")
            test_results.append(("Delete user - as manufacturer", False))
    except Exception as e:
        print_test("Delete user - as manufacturer", False, f"Exception: {str(e)}")
        test_results.append(("Delete user - as manufacturer", False))

    # ========== SCENARIO 9: Product cascade unpublish (bonus) ==========
    print("SCENARIO 9: Product cascade unpublish (bonus)")
    try:
        # Create a new manufacturer
        rand_id3 = random_string(6)
        mfr_with_products_email = f"mfr-products-{rand_id3}@test.com"
        mfr_with_products_data = {
            "email": mfr_with_products_email,
            "password": "Test@2026",
            "role": "manufacturer",
            "name": "Mfr With Products"
        }
        
        r = admin_session.post(f"{BASE_URL}/admin/users", json=mfr_with_products_data)
        if r.status_code == 201 and r.json().get("ok"):
            mfr_with_products_id = r.json()["user"]["id"]
            print(f"   Created manufacturer {mfr_with_products_id}")
            
            # Login as this manufacturer
            mfr_products_session = requests.Session()
            r = mfr_products_session.post(f"{BASE_URL}/auth/login", 
                                         json={"email": mfr_with_products_email, "password": "Test@2026"})
            
            if r.status_code == 200:
                # Create products via bulk upload
                products_data = {
                    "rows": [
                        {
                            "name": f"Test Product 1 {rand_id3}",
                            "sku": f"TST-{rand_id3}-001",
                            "category": "Sports Shoes",
                            "gender": "Men",
                            "mrp": 500,
                            "material": "Mesh",
                            "colors": "White,Black",
                            "sizes": "7,8,9",
                            "dispatch": "3 days",
                            "description": "Test product for deletion"
                        },
                        {
                            "name": f"Test Product 2 {rand_id3}",
                            "sku": f"TST-{rand_id3}-002",
                            "category": "Casual Shoes",
                            "gender": "Women",
                            "mrp": 600,
                            "material": "Leather",
                            "colors": "Brown",
                            "sizes": "6,7,8",
                            "dispatch": "5 days",
                            "description": "Another test product"
                        }
                    ]
                }
                
                r = mfr_products_session.post(f"{BASE_URL}/products/bulk", json=products_data)
                if r.status_code == 201:
                    created_count = r.json().get("created", 0)
                    print(f"   Created {created_count} products")
                    
                    # Now delete the manufacturer as admin
                    r = admin_session.delete(f"{BASE_URL}/admin/users/{mfr_with_products_id}")
                    data = r.json()
                    
                    if r.status_code == 200 and data.get("ok"):
                        summary = data.get("summary", {})
                        products_unpublished = summary.get("productsUnpublished", 0)
                        
                        if products_unpublished > 0:
                            print_test("Product cascade unpublish", True, 
                                      f"Status: 200, productsUnpublished={products_unpublished}")
                            test_results.append(("Product cascade unpublish", True))
                        else:
                            print_test("Product cascade unpublish", False, 
                                      f"productsUnpublished=0, expected > 0")
                            test_results.append(("Product cascade unpublish", False))
                    else:
                        print_test("Product cascade unpublish", False, 
                                  f"Failed to delete manufacturer. Status: {r.status_code}")
                        test_results.append(("Product cascade unpublish", False))
                else:
                    print_test("Product cascade unpublish", False, 
                              f"Failed to create products. Status: {r.status_code}")
                    test_results.append(("Product cascade unpublish", False))
            else:
                print_test("Product cascade unpublish", False, 
                          f"Failed to login as manufacturer. Status: {r.status_code}")
                test_results.append(("Product cascade unpublish", False))
        else:
            print_test("Product cascade unpublish", False, 
                      f"Failed to create manufacturer. Status: {r.status_code}")
            test_results.append(("Product cascade unpublish", False))
    except Exception as e:
        print_test("Product cascade unpublish", False, f"Exception: {str(e)}")
        test_results.append(("Product cascade unpublish", False))

    # ========== SCENARIO 10: Regression - users list still works ==========
    print("SCENARIO 10: Regression - users list still works (no tombstones)")
    try:
        r = admin_session.get(f"{BASE_URL}/admin/users")
        data = r.json()
        
        if r.status_code == 200 and data.get("ok"):
            users = data.get("users", [])
            tombstone_users = [u for u in users if u.get("tombstone") == True]
            
            if len(users) > 0 and len(tombstone_users) == 0:
                print_test("Users list regression", True, 
                          f"Status: 200, {len(users)} users returned, 0 tombstones")
                test_results.append(("Users list regression", True))
            else:
                print_test("Users list regression", False, 
                          f"Found {len(tombstone_users)} tombstone users in list")
                test_results.append(("Users list regression", False))
        else:
            print_test("Users list regression", False, f"Status: {r.status_code}, Body: {r.text[:200]}")
            test_results.append(("Users list regression", False))
    except Exception as e:
        print_test("Users list regression", False, f"Exception: {str(e)}")
        test_results.append(("Users list regression", False))

    # ========== SUMMARY ==========
    print("=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    passed = sum(1 for _, result in test_results if result)
    total = len(test_results)
    
    print(f"\nTotal Tests: {total}")
    print(f"Passed: {passed}")
    print(f"Failed: {total - passed}")
    print(f"Success Rate: {(passed/total*100):.1f}%\n")
    
    print("Detailed Results:")
    for name, result in test_results:
        status = "✅" if result else "❌"
        print(f"  {status} {name}")
    
    return test_results


if __name__ == "__main__":
    test_delete_user_endpoint()
