#!/usr/bin/env python3
"""
Focused re-test of Bulk Product Upload - Images Column Feature
Tests the new images column (comma-separated URLs, max 5) added to bulk upload.
"""
import requests
import io
import csv
import os

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test user (manufacturer)
MANUFACTURER = {"email": "seller@procur.in", "password": "Seller@2026"}

def print_test(name, passed, details=""):
    """Print test result"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"\n{status}: {name}")
    if details:
        print(f"  {details}")

def login(session, credentials):
    """Login and return session with cookies"""
    resp = session.post(f"{API_BASE}/auth/login", json=credentials)
    if resp.status_code == 200:
        data = resp.json()
        print(f"  Logged in as {credentials['email']}: {data.get('user', {}).get('role')}")
        return True
    print(f"  Login failed: {resp.status_code} {resp.text}")
    return False

def test_1_template_includes_images():
    """Test 1: GET /api/products/bulk/template - verify images column is 9th column"""
    print("\n" + "="*80)
    print("TEST 1: Template includes images column (9th position)")
    print("="*80)
    
    try:
        resp = requests.get(f"{API_BASE}/products/bulk/template", timeout=10)
        
        if resp.status_code != 200:
            print_test("Template download", False, f"Expected 200, got {resp.status_code}")
            return False
        
        lines = resp.text.strip().split('\n')
        if len(lines) < 4:
            print_test("Template line count", False, f"Expected at least 4 lines, got {len(lines)}")
            return False
        
        # Parse CSV properly using csv module
        csv_reader = csv.reader(io.StringIO(resp.text))
        csv_rows = list(csv_reader)
        
        if len(csv_rows) < 4:
            print_test("Template CSV rows", False, f"Expected at least 4 rows, got {len(csv_rows)}")
            return False
        
        # Check header line
        columns = csv_rows[0]
        
        # Expected order: name,sku,category,gender,mrp,material,colors,sizes,images,dispatch,description
        expected_order = ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'images', 'dispatch', 'description']
        
        if columns != expected_order:
            print_test("Template header order", False, f"Expected {expected_order}, got {columns}")
            return False
        
        # Verify images is at index 8 (9th column, 0-indexed)
        if columns[8] != 'images':
            print_test("Images column position", False, f"Expected 'images' at position 9, got '{columns[8]}'")
            return False
        
        # Check that at least one sample row has non-empty image URLs
        has_sample_images = False
        for i in range(1, len(csv_rows)):
            row_data = csv_rows[i]
            # Images column is at index 8
            if len(row_data) > 8:
                images_field = row_data[8].strip()
                if images_field and 'http' in images_field.lower():
                    has_sample_images = True
                    print(f"  Sample row {i} has images: {images_field[:60]}...")
                    break
        
        if not has_sample_images:
            print_test("Template sample images", False, "No sample row contains image URLs")
            return False
        
        print_test("Template includes images column", True, 
                   f"Header: {', '.join(columns)}\n  Images is 9th column (index 8)\n  Sample rows contain image URLs")
        return True
        
    except Exception as e:
        print_test("Template includes images column", False, f"Exception: {str(e)}")
        return False

def test_2_parse_csv_with_image_urls():
    """Test 2: Parse CSV with valid/invalid image URLs"""
    print("\n" + "="*80)
    print("TEST 2: Parse CSV with valid/invalid image URLs")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Parse CSV with images", False, "Failed to login as manufacturer")
            return False
        
        # Create CSV with 4 rows:
        # 1. Row with 2 valid https URLs -> should be in rows
        # 2. Row with 1 valid URL -> should be in rows
        # 3. Row with invalid URL (not-a-url) -> should be in errors
        # 4. Row with 6 URLs -> should be in errors (max 5 allowed)
        csv_data = [
            ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'images', 'dispatch', 'description'],
            ['Product A', 'IMG-A-001', 'Sports Shoes', 'Men', '599', 'Mesh', 'White', '7,8,9', 
             'https://cdn.example.com/a1.jpg, https://cdn.example.com/a2.jpg', '3 days', 'Two valid URLs'],
            ['Product B', 'IMG-B-002', 'Casual Shoes', 'Women', '499', 'Canvas', 'Blue', '6,7,8', 
             'https://cdn.example.com/b1.jpg', '3 days', 'Single valid URL'],
            ['Product C', 'IMG-C-003', 'Formal Shoes', 'Men', '899', 'Leather', 'Black', '8,9,10', 
             'not-a-url', '5 days', 'Invalid URL'],
            ['Product D', 'IMG-D-004', 'Kids Shoes', 'Kids', '349', 'PU', 'Red', '4,5,6', 
             'https://cdn.example.com/d1.jpg, https://cdn.example.com/d2.jpg, https://cdn.example.com/d3.jpg, https://cdn.example.com/d4.jpg, https://cdn.example.com/d5.jpg, https://cdn.example.com/d6.jpg', 
             '3 days', 'Six URLs (exceeds max 5)'],
        ]
        
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerows(csv_data)
        csv_content = output.getvalue()
        
        files = {'file': ('test_images.csv', io.BytesIO(csv_content.encode()), 'text/csv')}
        resp = session.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code != 200:
            print_test("Parse CSV with images", False, f"Expected 200, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        
        if not data.get('ok'):
            print_test("Parse CSV with images", False, f"Response ok=false: {data}")
            return False
        
        rows = data.get('rows', [])
        errors = data.get('errors', [])
        total = data.get('total', 0)
        
        # Should have 2 valid rows (Product A and B)
        if len(rows) != 2:
            print_test("Parse CSV - valid rows", False, f"Expected 2 valid rows, got {len(rows)}")
            print(f"  Rows: {rows}")
            print(f"  Errors: {errors}")
            return False
        
        # Should have 2 errors (Product C and D)
        if len(errors) != 2:
            print_test("Parse CSV - error count", False, f"Expected 2 errors, got {len(errors)}: {errors}")
            return False
        
        # Check error messages
        error_messages = []
        for err in errors:
            error_messages.append({
                'row': err.get('row'),
                'errors': err.get('errors', [])
            })
        
        # Find error for row 4 (Product C - invalid URL)
        row_4_error = next((e for e in error_messages if e['row'] == 4), None)
        if not row_4_error:
            print_test("Parse CSV - invalid URL error", False, f"Expected error for row 4, got errors: {error_messages}")
            return False
        
        # Check that error message mentions "not a valid http(s) URL"
        error_text = ' '.join(row_4_error['errors'])
        if 'not a valid http' not in error_text.lower():
            print_test("Parse CSV - invalid URL message", False, f"Expected 'not a valid http(s) URL' in error, got: {error_text}")
            return False
        
        # Find error for row 5 (Product D - 6 URLs)
        row_5_error = next((e for e in error_messages if e['row'] == 5), None)
        if not row_5_error:
            print_test("Parse CSV - max URLs error", False, f"Expected error for row 5, got errors: {error_messages}")
            return False
        
        # Check that error message mentions "max 5 URLs"
        error_text = ' '.join(row_5_error['errors'])
        if 'max 5' not in error_text.lower():
            print_test("Parse CSV - max URLs message", False, f"Expected 'max 5 URLs' in error, got: {error_text}")
            return False
        
        # Verify total count
        if total != 2:
            print_test("Parse CSV - total", False, f"Expected total=2, got {total}")
            return False
        
        print_test("Parse CSV with images", True, 
                   f"Valid rows: {len(rows)}, Errors: {len(errors)}, Total: {total}\n" +
                   f"  Valid: {[r.get('name') for r in rows]}\n" +
                   f"  Errors: Row 4 (invalid URL), Row 5 (max 5 URLs)")
        return True
        
    except Exception as e:
        print_test("Parse CSV with images", False, f"Exception: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

def test_3_commit_stores_images_as_array():
    """Test 3: Commit stores images correctly as array"""
    print("\n" + "="*80)
    print("TEST 3: Commit stores images correctly as array")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Commit with images", False, "Failed to login as manufacturer")
            return False
        
        # Create 2 products:
        # 1. One with 2 comma-separated image URLs
        # 2. One with empty images field
        payload = {
            "rows": [
                {
                    "name": "Image Test Product A",
                    "sku": "IMG-TEST-A-001",
                    "category": "Sports Shoes",
                    "gender": "Men",
                    "mrp": 599,
                    "material": "Mesh",
                    "colors": "White,Black",
                    "sizes": "7,8,9",
                    "images": "https://cdn.example.com/a.jpg, https://cdn.example.com/b.jpg",
                    "dispatch": "3 days",
                    "description": "Product with 2 images"
                },
                {
                    "name": "Image Test Product B",
                    "sku": "IMG-TEST-B-002",
                    "category": "Casual Shoes",
                    "gender": "Women",
                    "mrp": 499,
                    "material": "Canvas",
                    "colors": "Blue",
                    "sizes": "6,7,8",
                    "images": "",  # Empty images
                    "dispatch": "3 days",
                    "description": "Product with no images"
                }
            ]
        }
        
        resp = session.post(f"{API_BASE}/products/bulk", json=payload, timeout=10)
        
        if resp.status_code != 201:
            print_test("Commit with images", False, f"Expected 201, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        
        if not data.get('ok'):
            print_test("Commit with images", False, f"Response ok=false: {data}")
            return False
        
        created = data.get('created', 0)
        if created != 2:
            print_test("Commit with images - created count", False, f"Expected 2 created, got {created}")
            return False
        
        # Now fetch the products to verify images are stored correctly
        resp = session.get(f"{API_BASE}/products/mine", timeout=10)
        
        if resp.status_code != 200:
            print_test("Fetch products", False, f"Expected 200, got {resp.status_code}: {resp.text}")
            return False
        
        products_data = resp.json()
        products = products_data.get('products', [])
        
        # Find our test products
        product_a = None
        product_b = None
        for p in products:
            if p.get('name') == 'Image Test Product A':
                product_a = p
            elif p.get('name') == 'Image Test Product B':
                product_b = p
        
        if not product_a:
            print_test("Find Product A", False, "Image Test Product A not found in products")
            return False
        
        if not product_b:
            print_test("Find Product B", False, "Image Test Product B not found in products")
            return False
        
        # Verify Product A has images as array
        images_a = product_a.get('images')
        if not isinstance(images_a, list):
            print_test("Product A images type", False, f"Expected images to be array, got {type(images_a)}: {images_a}")
            return False
        
        if len(images_a) != 2:
            print_test("Product A images count", False, f"Expected 2 images, got {len(images_a)}: {images_a}")
            return False
        
        expected_urls = ["https://cdn.example.com/a.jpg", "https://cdn.example.com/b.jpg"]
        if images_a != expected_urls:
            print_test("Product A images content", False, f"Expected {expected_urls}, got {images_a}")
            return False
        
        # Verify Product B has empty images array
        images_b = product_b.get('images')
        if not isinstance(images_b, list):
            print_test("Product B images type", False, f"Expected images to be array, got {type(images_b)}: {images_b}")
            return False
        
        if len(images_b) != 0:
            print_test("Product B images count", False, f"Expected empty array, got {len(images_b)}: {images_b}")
            return False
        
        print_test("Commit stores images as array", True, 
                   f"Product A: images = {images_a}\n" +
                   f"  Product B: images = {images_b}\n" +
                   f"  Both stored as proper arrays (not strings)")
        return True
        
    except Exception as e:
        print_test("Commit stores images as array", False, f"Exception: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

def test_4_header_alias_mapping():
    """Test 4: Header alias mapping works for images column"""
    print("\n" + "="*80)
    print("TEST 4: Header alias mapping for images column")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Header alias mapping", False, "Failed to login as manufacturer")
            return False
        
        # Create CSV with header "Image URLs" (with capital + spaces) instead of "images"
        csv_data = [
            ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'Image URLs', 'dispatch', 'description'],
            ['Alias Test Product', 'ALIAS-001', 'Sports Shoes', 'Men', '599', 'Mesh', 'White', '7,8,9', 
             'https://cdn.example.com/alias1.jpg, https://cdn.example.com/alias2.jpg', '3 days', 'Testing header alias'],
        ]
        
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerows(csv_data)
        csv_content = output.getvalue()
        
        files = {'file': ('test_alias.csv', io.BytesIO(csv_content.encode()), 'text/csv')}
        resp = session.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code != 200:
            print_test("Header alias mapping", False, f"Expected 200, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        
        if not data.get('ok'):
            print_test("Header alias mapping", False, f"Response ok=false: {data}")
            return False
        
        rows = data.get('rows', [])
        
        if len(rows) != 1:
            print_test("Header alias mapping - row count", False, f"Expected 1 row, got {len(rows)}")
            return False
        
        # Check that the row has 'images' field (mapped from 'Image URLs')
        row = rows[0]
        if 'images' not in row:
            print_test("Header alias mapping - images field", False, f"Expected 'images' field in row, got keys: {list(row.keys())}")
            return False
        
        # Verify the images field contains the URLs
        images_value = row.get('images', '')
        if 'https://cdn.example.com/alias1.jpg' not in images_value:
            print_test("Header alias mapping - URL content", False, f"Expected URLs in images field, got: {images_value}")
            return False
        
        print_test("Header alias mapping", True, 
                   f"Header 'Image URLs' correctly mapped to 'images' field\n" +
                   f"  Row images: {images_value}")
        return True
        
    except Exception as e:
        print_test("Header alias mapping", False, f"Exception: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

def main():
    """Run all focused image tests"""
    print("\n" + "="*80)
    print("BULK PRODUCT UPLOAD - IMAGES COLUMN FOCUSED RE-TEST")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    print("\nTesting the new 'images' column feature (comma-separated URLs, max 5)")
    
    results = []
    
    # Run 4 focused tests
    results.append(("Test 1: Template includes images column", test_1_template_includes_images()))
    results.append(("Test 2: Parse CSV with valid/invalid image URLs", test_2_parse_csv_with_image_urls()))
    results.append(("Test 3: Commit stores images as array", test_3_commit_stores_images_as_array()))
    results.append(("Test 4: Header alias mapping", test_4_header_alias_mapping()))
    
    # Summary
    print("\n" + "="*80)
    print("TEST SUMMARY - IMAGES COLUMN FEATURE")
    print("="*80)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {name}")
    
    print("\n" + "="*80)
    print(f"TOTAL: {passed}/{total} tests passed ({passed*100//total if total > 0 else 0}%)")
    print("="*80)
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
