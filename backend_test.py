#!/usr/bin/env python3
"""
Backend test for admin product CRUD and bulk actions.
Tests POST /api/admin/products/{id}, DELETE /api/admin/products/{id}, and POST /api/admin/products/bulk
"""
import requests
import os
import random
import string

BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_URL = f"{BASE_URL}/api"

def random_suffix():
    """Generate random suffix for unique product names/SKUs"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

def test_admin_product_crud_and_bulk():
    """Test admin product CRUD and bulk actions"""
    print("\n" + "="*80)
    print("ADMIN PRODUCT CRUD & BULK ACTIONS TEST")
    print("="*80)
    
    # Step 1: Login as admin
    print("\n[1] Login as admin (stupidsid / NYE@2022)...")
    admin_session = requests.Session()
    r = admin_session.post(f"{API_URL}/admin/auth/login", json={
        "username": "stupidsid",
        "password": "NYE@2022"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code != 200:
        print(f"    ❌ FAILED: Admin login failed: {r.text}")
        return
    print(f"    ✅ Admin login successful")
    
    # Step 2: Login as manufacturer to create test products
    print("\n[2] Login as manufacturer (seller@procur.in / Seller@2026)...")
    mfr_session = requests.Session()
    r = mfr_session.post(f"{API_URL}/auth/login", json={
        "email": "seller@procur.in",
        "password": "Seller@2026"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code != 200:
        print(f"    ❌ FAILED: Manufacturer login failed: {r.text}")
        return
    print(f"    ✅ Manufacturer login successful")
    
    # Step 3: Create 3 test products
    print("\n[3] Creating 3 test products as manufacturer...")
    rand = random_suffix()
    products_data = [
        {"name": f"AdmProd-A-{rand}", "sku": f"ADM-A-{rand}", "category": "Sports Shoes", "mrp": 200},
        {"name": f"AdmProd-B-{rand}", "sku": f"ADM-B-{rand}", "category": "Formal", "mrp": 300},
        {"name": f"AdmProd-C-{rand}", "sku": f"ADM-C-{rand}", "category": "Casual", "mrp": 150}
    ]
    
    r = mfr_session.post(f"{API_URL}/products/bulk", json={"rows": products_data})
    print(f"    Status: {r.status_code}")
    if r.status_code != 201:
        print(f"    ❌ FAILED: Product creation failed: {r.text}")
        return
    
    result = r.json()
    print(f"    ✅ Created {result.get('created', 0)} products")
    
    # Get the created product IDs
    r = mfr_session.get(f"{API_URL}/products/mine")
    if r.status_code != 200:
        print(f"    ❌ FAILED: Could not fetch products: {r.text}")
        return
    
    all_products = r.json().get('products', [])
    test_products = [p for p in all_products if p['name'].startswith(f"AdmProd-") and rand in p['name']]
    
    if len(test_products) < 3:
        print(f"    ❌ FAILED: Expected 3 test products, found {len(test_products)}")
        return
    
    product_ids = [p['id'] for p in test_products]
    print(f"    Product IDs: {product_ids}")
    
    # Test 1: Update product - mrp only
    print("\n[TEST 1] POST /api/admin/products/{id} - Update mrp only")
    r = admin_session.post(f"{API_URL}/admin/products/{product_ids[0]}", json={"mrp": 250})
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok') and data.get('product', {}).get('mrp') == 250:
            print(f"    ✅ PASS: MRP updated to 250")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Verify via GET
    r = admin_session.get(f"{API_URL}/admin/products")
    if r.status_code == 200:
        products = r.json().get('products', [])
        updated_product = next((p for p in products if p['id'] == product_ids[0]), None)
        if updated_product and updated_product.get('mrp') == 250:
            print(f"    ✅ Verified: GET /api/admin/products shows mrp=250")
        else:
            print(f"    ⚠️  Warning: Could not verify mrp update via GET")
    
    # Test 2: Update stock to 0 (should set outOfStock=true)
    print("\n[TEST 2] POST /api/admin/products/{id} - Update stock to 0")
    r = admin_session.post(f"{API_URL}/admin/products/{product_ids[0]}", json={"stock": 0})
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        product = data.get('product', {})
        if data.get('ok') and product.get('stock') == 0 and product.get('outOfStock') == True:
            print(f"    ✅ PASS: Stock=0, outOfStock=true")
        else:
            print(f"    ❌ FAIL: Expected stock=0 and outOfStock=true, got: {product}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Test 3: Update stock back to 20 (should set outOfStock=false)
    print("\n[TEST 3] POST /api/admin/products/{id} - Update stock to 20")
    r = admin_session.post(f"{API_URL}/admin/products/{product_ids[0]}", json={"stock": 20})
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        product = data.get('product', {})
        if data.get('ok') and product.get('stock') == 20 and product.get('outOfStock') == False:
            print(f"    ✅ PASS: Stock=20, outOfStock=false")
        else:
            print(f"    ❌ FAIL: Expected stock=20 and outOfStock=false, got: {product}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Test 4: Invalid mrp (negative)
    print("\n[TEST 4] POST /api/admin/products/{id} - Invalid mrp (-10)")
    r = admin_session.post(f"{API_URL}/admin/products/{product_ids[0]}", json={"mrp": -10})
    print(f"    Status: {r.status_code}")
    if r.status_code == 400:
        data = r.json()
        if 'Invalid value for mrp' in data.get('error', ''):
            print(f"    ✅ PASS: Rejected with 400 'Invalid value for mrp'")
        else:
            print(f"    ⚠️  Warning: Got 400 but different error: {data.get('error')}")
    else:
        print(f"    ❌ FAIL: Expected 400, got {r.status_code}: {r.text}")
    
    # Test 5: Update name
    print("\n[TEST 5] POST /api/admin/products/{id} - Update name")
    r = admin_session.post(f"{API_URL}/admin/products/{product_ids[0]}", json={"name": "Renamed Product X"})
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok') and data.get('product', {}).get('name') == "Renamed Product X":
            print(f"    ✅ PASS: Name updated to 'Renamed Product X'")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Test 6: Empty body
    print("\n[TEST 6] POST /api/admin/products/{id} - Empty body")
    r = admin_session.post(f"{API_URL}/admin/products/{product_ids[0]}", json={})
    print(f"    Status: {r.status_code}")
    if r.status_code == 400:
        data = r.json()
        if 'Nothing to update' in data.get('error', ''):
            print(f"    ✅ PASS: Rejected with 400 'Nothing to update'")
        else:
            print(f"    ⚠️  Warning: Got 400 but different error: {data.get('error')}")
    else:
        print(f"    ❌ FAIL: Expected 400, got {r.status_code}: {r.text}")
    
    # Test 7: Unknown product ID
    print("\n[TEST 7] POST /api/admin/products/{id} - Unknown ID")
    fake_id = "00000000-0000-0000-0000-000000000000"
    r = admin_session.post(f"{API_URL}/admin/products/{fake_id}", json={"mrp": 100})
    print(f"    Status: {r.status_code}")
    if r.status_code == 400:
        data = r.json()
        if 'Product not found' in data.get('error', ''):
            print(f"    ✅ PASS: Rejected with 400 'Product not found'")
        else:
            print(f"    ⚠️  Warning: Got 400 but different error: {data.get('error')}")
    else:
        print(f"    ❌ FAIL: Expected 400, got {r.status_code}: {r.text}")
    
    # Test 8: Delete single product
    print("\n[TEST 8] DELETE /api/admin/products/{id} - Delete single")
    r = admin_session.delete(f"{API_URL}/admin/products/{product_ids[0]}")
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok'):
            print(f"    ✅ PASS: Product deleted successfully")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Test 9: Try to delete same product again (should fail)
    print("\n[TEST 9] DELETE /api/admin/products/{id} - Delete same ID again")
    r = admin_session.delete(f"{API_URL}/admin/products/{product_ids[0]}")
    print(f"    Status: {r.status_code}")
    if r.status_code == 400:
        data = r.json()
        if 'Product not found' in data.get('error', ''):
            print(f"    ✅ PASS: Rejected with 400 'Product not found'")
        else:
            print(f"    ⚠️  Warning: Got 400 but different error: {data.get('error')}")
    else:
        print(f"    ❌ FAIL: Expected 400, got {r.status_code}: {r.text}")
    
    # Now use the remaining 2 products for bulk actions
    remaining_ids = product_ids[1:]  # product_ids[1] and product_ids[2]
    
    # Test 10: Bulk publish
    print("\n[TEST 10] POST /api/admin/products/bulk - Bulk publish")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": remaining_ids,
        "action": "publish"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok') and data.get('affected', 0) >= 1:
            print(f"    ✅ PASS: Bulk publish affected {data.get('affected')} products")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Verify published=true
    r = admin_session.get(f"{API_URL}/admin/products")
    if r.status_code == 200:
        products = r.json().get('products', [])
        published_count = sum(1 for p in products if p['id'] in remaining_ids and p.get('published') == True)
        if published_count == len(remaining_ids):
            print(f"    ✅ Verified: Both products have published=true")
        else:
            print(f"    ⚠️  Warning: Expected {len(remaining_ids)} published, found {published_count}")
    
    # Test 11: Bulk unpublish
    print("\n[TEST 11] POST /api/admin/products/bulk - Bulk unpublish")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": remaining_ids,
        "action": "unpublish"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok'):
            print(f"    ✅ PASS: Bulk unpublish affected {data.get('affected')} products")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Verify published=false
    r = admin_session.get(f"{API_URL}/admin/products")
    if r.status_code == 200:
        products = r.json().get('products', [])
        unpublished_count = sum(1 for p in products if p['id'] in remaining_ids and p.get('published') == False)
        if unpublished_count == len(remaining_ids):
            print(f"    ✅ Verified: Both products have published=false")
        else:
            print(f"    ⚠️  Warning: Expected {len(remaining_ids)} unpublished, found {unpublished_count}")
    
    # Test 12: Bulk out_of_stock
    print("\n[TEST 12] POST /api/admin/products/bulk - Bulk out_of_stock")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": remaining_ids,
        "action": "out_of_stock"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok'):
            print(f"    ✅ PASS: Bulk out_of_stock affected {data.get('affected')} products")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Verify stock=0 and outOfStock=true
    r = admin_session.get(f"{API_URL}/admin/products")
    if r.status_code == 200:
        products = r.json().get('products', [])
        oos_count = sum(1 for p in products if p['id'] in remaining_ids and p.get('stock') == 0 and p.get('outOfStock') == True)
        if oos_count == len(remaining_ids):
            print(f"    ✅ Verified: Both products have stock=0 and outOfStock=true")
        else:
            print(f"    ⚠️  Warning: Expected {len(remaining_ids)} out of stock, found {oos_count}")
    
    # Test 13: Bulk in_stock
    print("\n[TEST 13] POST /api/admin/products/bulk - Bulk in_stock")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": remaining_ids,
        "action": "in_stock"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok'):
            print(f"    ✅ PASS: Bulk in_stock affected {data.get('affected')} products")
        else:
            print(f"    ❌ FAIL: Response: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Verify outOfStock=false
    r = admin_session.get(f"{API_URL}/admin/products")
    if r.status_code == 200:
        products = r.json().get('products', [])
        in_stock_count = sum(1 for p in products if p['id'] in remaining_ids and p.get('outOfStock') == False)
        if in_stock_count == len(remaining_ids):
            print(f"    ✅ Verified: Both products have outOfStock=false")
        else:
            print(f"    ⚠️  Warning: Expected {len(remaining_ids)} in stock, found {in_stock_count}")
    
    # Test 14: Bulk delete
    print("\n[TEST 14] POST /api/admin/products/bulk - Bulk delete")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": remaining_ids,
        "action": "delete"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        if data.get('ok') and data.get('affected') == 2:
            print(f"    ✅ PASS: Bulk delete affected 2 products")
        else:
            print(f"    ❌ FAIL: Expected affected=2, got: {data}")
    else:
        print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
    
    # Verify products no longer in list
    r = admin_session.get(f"{API_URL}/admin/products")
    if r.status_code == 200:
        products = r.json().get('products', [])
        deleted_count = sum(1 for p in products if p['id'] in remaining_ids)
        if deleted_count == 0:
            print(f"    ✅ Verified: Deleted products no longer in GET /api/admin/products")
        else:
            print(f"    ⚠️  Warning: Found {deleted_count} deleted products still in list")
    
    # Test 15: Empty ids array
    print("\n[TEST 15] POST /api/admin/products/bulk - Empty ids array")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": [],
        "action": "delete"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 400:
        data = r.json()
        if 'No products selected' in data.get('error', ''):
            print(f"    ✅ PASS: Rejected with 400 'No products selected'")
        else:
            print(f"    ⚠️  Warning: Got 400 but different error: {data.get('error')}")
    else:
        print(f"    ❌ FAIL: Expected 400, got {r.status_code}: {r.text}")
    
    # Test 16: Unknown action
    print("\n[TEST 16] POST /api/admin/products/bulk - Unknown action")
    r = admin_session.post(f"{API_URL}/admin/products/bulk", json={
        "ids": [fake_id],
        "action": "nuke"
    })
    print(f"    Status: {r.status_code}")
    if r.status_code == 400:
        data = r.json()
        if 'Unknown action' in data.get('error', ''):
            print(f"    ✅ PASS: Rejected with 400 'Unknown action'")
        else:
            print(f"    ⚠️  Warning: Got 400 but different error: {data.get('error')}")
    else:
        print(f"    ❌ FAIL: Expected 400, got {r.status_code}: {r.text}")
    
    # Test 17: Non-admin session (retailer)
    print("\n[TEST 17] Non-admin session - Retailer attempting admin endpoint")
    retailer_session = requests.Session()
    r = retailer_session.post(f"{API_URL}/auth/login", json={
        "email": "demo@procur.in",
        "password": "Demo@2026"
    })
    if r.status_code == 200:
        r = retailer_session.post(f"{API_URL}/admin/products/bulk", json={
            "ids": [fake_id],
            "action": "delete"
        })
        print(f"    Status: {r.status_code}")
        if r.status_code == 403:
            print(f"    ✅ PASS: Retailer rejected with 403")
        else:
            print(f"    ❌ FAIL: Expected 403, got {r.status_code}: {r.text}")
    else:
        print(f"    ⚠️  Warning: Could not login as retailer")
    
    # Test 18: Regression - old publish toggle endpoint still works
    print("\n[TEST 18] Regression - POST /api/admin/products/{id}/publish still works")
    # Create one more product for this test
    rand2 = random_suffix()
    r = mfr_session.post(f"{API_URL}/products/bulk", json={
        "rows": [{"name": f"RegTest-{rand2}", "sku": f"REG-{rand2}", "category": "Sports Shoes", "mrp": 100}]
    })
    if r.status_code == 201:
        r = mfr_session.get(f"{API_URL}/products/mine")
        if r.status_code == 200:
            products = r.json().get('products', [])
            reg_product = next((p for p in products if p['name'].startswith(f"RegTest-{rand2}")), None)
            if reg_product:
                reg_id = reg_product['id']
                r = admin_session.post(f"{API_URL}/admin/products/{reg_id}/publish", json={"published": True})
                print(f"    Status: {r.status_code}")
                if r.status_code == 200:
                    data = r.json()
                    if data.get('ok'):
                        print(f"    ✅ PASS: Old publish toggle endpoint still works")
                    else:
                        print(f"    ❌ FAIL: Response: {data}")
                else:
                    print(f"    ❌ FAIL: Expected 200, got {r.status_code}: {r.text}")
            else:
                print(f"    ⚠️  Warning: Could not find regression test product")
        else:
            print(f"    ⚠️  Warning: Could not fetch products for regression test")
    else:
        print(f"    ⚠️  Warning: Could not create product for regression test")
    
    print("\n" + "="*80)
    print("ADMIN PRODUCT CRUD & BULK ACTIONS TEST COMPLETE")
    print("="*80)

if __name__ == "__main__":
    try:
        test_admin_product_crud_and_bulk()
    except Exception as e:
        print(f"\n❌ TEST FAILED WITH EXCEPTION: {e}")
        import traceback
        traceback.print_exc()
