#!/usr/bin/env python3
"""
Backend API tests for Procur B2B Marketplace - Bulk Product Upload (Sprint 3.3)
Tests the template, parse, and commit endpoints for bulk product upload.
"""
import requests
import io
import csv
import os
from openpyxl import Workbook

# Base URL from environment
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

# Test users
MANUFACTURER = {"email": "seller@procur.in", "password": "Seller@2026"}
RETAILER = {"email": "retailer@test.com", "password": "Test@1234"}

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

def test_template_download():
    """Test 1: GET /api/products/bulk/template - public CSV template"""
    print("\n" + "="*80)
    print("TEST 1: Template Download (GET /api/products/bulk/template)")
    print("="*80)
    
    try:
        resp = requests.get(f"{API_BASE}/products/bulk/template", timeout=10)
        
        # Check status
        if resp.status_code != 200:
            print_test("Template download status", False, f"Expected 200, got {resp.status_code}")
            return False
        
        # Check Content-Type
        content_type = resp.headers.get('Content-Type', '')
        if 'text/csv' not in content_type:
            print_test("Template Content-Type", False, f"Expected text/csv, got {content_type}")
            return False
        
        # Check Content-Disposition
        disposition = resp.headers.get('Content-Disposition', '')
        if 'attachment' not in disposition:
            print_test("Template Content-Disposition", False, f"Expected attachment, got {disposition}")
            return False
        
        # Check content
        lines = resp.text.strip().split('\n')
        if len(lines) < 4:
            print_test("Template line count", False, f"Expected 4 lines (header + 3 samples), got {len(lines)}")
            return False
        
        # Check header
        expected_headers = ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'dispatch', 'description']
        header = lines[0].strip()
        if header != ','.join(expected_headers):
            print_test("Template headers", False, f"Expected {expected_headers}, got {header}")
            return False
        
        print_test("Template download", True, f"Headers: {header}\nSample rows: {len(lines)-1}")
        return True
        
    except Exception as e:
        print_test("Template download", False, f"Exception: {str(e)}")
        return False

def test_parse_unauthenticated():
    """Test 2a: POST /api/products/bulk/parse without auth -> 401"""
    print("\n" + "="*80)
    print("TEST 2a: Parse - Unauthenticated (401)")
    print("="*80)
    
    try:
        # Create a simple CSV in memory
        csv_content = "name,sku,category,mrp\nTest Product,TEST-001,Sports Shoes,499"
        files = {'file': ('test.csv', io.BytesIO(csv_content.encode()), 'text/csv')}
        
        resp = requests.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code == 401:
            print_test("Parse unauthenticated", True, f"Correctly rejected with 401")
            return True
        else:
            print_test("Parse unauthenticated", False, f"Expected 401, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Parse unauthenticated", False, f"Exception: {str(e)}")
        return False

def test_parse_wrong_role():
    """Test 2b: POST /api/products/bulk/parse as retailer -> 403"""
    print("\n" + "="*80)
    print("TEST 2b: Parse - Wrong Role (403)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as retailer
        if not login(session, RETAILER):
            print_test("Parse wrong role", False, "Failed to login as retailer")
            return False
        
        # Try to parse
        csv_content = "name,sku,category,mrp\nTest Product,TEST-001,Sports Shoes,499"
        files = {'file': ('test.csv', io.BytesIO(csv_content.encode()), 'text/csv')}
        
        resp = session.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code == 403:
            data = resp.json()
            print_test("Parse wrong role", True, f"Correctly rejected with 403: {data.get('error')}")
            return True
        else:
            print_test("Parse wrong role", False, f"Expected 403, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Parse wrong role", False, f"Exception: {str(e)}")
        return False

def test_parse_no_file():
    """Test 2c: POST /api/products/bulk/parse without file -> 400"""
    print("\n" + "="*80)
    print("TEST 2c: Parse - No File (400)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Parse no file", False, "Failed to login as manufacturer")
            return False
        
        # Send empty form
        resp = session.post(f"{API_BASE}/products/bulk/parse", data={}, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            print_test("Parse no file", True, f"Correctly rejected with 400: {data.get('error')}")
            return True
        else:
            print_test("Parse no file", False, f"Expected 400, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Parse no file", False, f"Exception: {str(e)}")
        return False

def test_parse_wrong_extension():
    """Test 2d: POST /api/products/bulk/parse with .txt file -> 400"""
    print("\n" + "="*80)
    print("TEST 2d: Parse - Wrong Extension (400)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Parse wrong extension", False, "Failed to login as manufacturer")
            return False
        
        # Send .txt file
        files = {'file': ('test.txt', io.BytesIO(b'some text'), 'text/plain')}
        resp = session.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            error = data.get('error', '')
            if 'csv' in error.lower() or 'xlsx' in error.lower() or 'xls' in error.lower():
                print_test("Parse wrong extension", True, f"Correctly rejected with 400: {error}")
                return True
            else:
                print_test("Parse wrong extension", False, f"Got 400 but wrong error message: {error}")
                return False
        else:
            print_test("Parse wrong extension", False, f"Expected 400, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Parse wrong extension", False, f"Exception: {str(e)}")
        return False

def test_parse_valid_csv():
    """Test 2e: POST /api/products/bulk/parse with valid CSV (mixed rows, blank row skipped)"""
    print("\n" + "="*80)
    print("TEST 2e: Parse - Valid CSV with Mixed Rows")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Parse valid CSV", False, "Failed to login as manufacturer")
            return False
        
        # Create CSV with mixed valid/invalid/blank rows
        csv_data = [
            ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'dispatch', 'description'],
            ['Runner Pro', 'RUN-001', 'Sports Shoes', 'Men', '499', 'Mesh', 'White,Black', '7,8,9', '3 days', 'Nice runner'],
            ['Leather Derby', 'DBY-002', 'Formal Shoes', 'Men', '899', 'Leather', 'Brown', '8,9,10', '5 days', 'Formal'],
            ['', 'BAD-003', 'Kids', 'Kids', '349', 'PU', 'Blue', '4,5', '3 days', 'Missing name'],  # Invalid: no name
            ['Broken MRP', 'BAD-004', 'Casual', 'Men', '-10', 'Canvas', 'Red', '7,8', '3 days', 'Bad mrp'],  # Invalid: negative mrp
            ['', '', '', '', '', '', '', '', '', ''],  # Blank row - should be skipped
        ]
        
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerows(csv_data)
        csv_content = output.getvalue()
        
        files = {'file': ('test.csv', io.BytesIO(csv_content.encode()), 'text/csv')}
        resp = session.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code != 200:
            print_test("Parse valid CSV", False, f"Expected 200, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        
        # Check structure
        if not data.get('ok'):
            print_test("Parse valid CSV", False, f"Response ok=false: {data}")
            return False
        
        rows = data.get('rows', [])
        errors = data.get('errors', [])
        total = data.get('total', 0)
        
        # Should have 2 valid rows
        if len(rows) != 2:
            print_test("Parse valid CSV - row count", False, f"Expected 2 valid rows, got {len(rows)}")
            return False
        
        # Should have 2 errors (row 4 and 5)
        if len(errors) != 2:
            print_test("Parse valid CSV - error count", False, f"Expected 2 errors, got {len(errors)}: {errors}")
            return False
        
        # Check error rows
        error_rows = [e.get('row') for e in errors]
        if 4 not in error_rows or 5 not in error_rows:
            print_test("Parse valid CSV - error rows", False, f"Expected errors on rows 4 and 5, got {error_rows}")
            return False
        
        # Blank row should NOT appear in errors or rows
        if 6 in error_rows:
            print_test("Parse valid CSV - blank row", False, "Blank row should be silently skipped, not in errors")
            return False
        
        # Check total
        if total != 2:
            print_test("Parse valid CSV - total", False, f"Expected total=2, got {total}")
            return False
        
        print_test("Parse valid CSV", True, f"Valid rows: {len(rows)}, Errors: {len(errors)}, Total: {total}")
        print(f"  Valid products: {[r.get('name') for r in rows]}")
        print(f"  Errors: {[(e.get('row'), e.get('errors')) for e in errors]}")
        return True
        
    except Exception as e:
        print_test("Parse valid CSV", False, f"Exception: {str(e)}")
        return False

def test_parse_valid_xlsx():
    """Test 2f: POST /api/products/bulk/parse with valid XLSX (same data as CSV)"""
    print("\n" + "="*80)
    print("TEST 2f: Parse - Valid XLSX with Mixed Rows")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Parse valid XLSX", False, "Failed to login as manufacturer")
            return False
        
        # Create XLSX with same data as CSV test
        wb = Workbook()
        ws = wb.active
        
        xlsx_data = [
            ['name', 'sku', 'category', 'gender', 'mrp', 'material', 'colors', 'sizes', 'dispatch', 'description'],
            ['Runner Pro', 'RUN-001', 'Sports Shoes', 'Men', 499, 'Mesh', 'White,Black', '7,8,9', '3 days', 'Nice runner'],
            ['Leather Derby', 'DBY-002', 'Formal Shoes', 'Men', 899, 'Leather', 'Brown', '8,9,10', '5 days', 'Formal'],
            ['', 'BAD-003', 'Kids', 'Kids', 349, 'PU', 'Blue', '4,5', '3 days', 'Missing name'],  # Invalid: no name
            ['Broken MRP', 'BAD-004', 'Casual', 'Men', -10, 'Canvas', 'Red', '7,8', '3 days', 'Bad mrp'],  # Invalid: negative mrp
            ['', '', '', '', '', '', '', '', '', ''],  # Blank row - should be skipped
        ]
        
        for row in xlsx_data:
            ws.append(row)
        
        # Save to BytesIO
        xlsx_buffer = io.BytesIO()
        wb.save(xlsx_buffer)
        xlsx_buffer.seek(0)
        
        files = {'file': ('test.xlsx', xlsx_buffer, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
        resp = session.post(f"{API_BASE}/products/bulk/parse", files=files, timeout=10)
        
        if resp.status_code != 200:
            print_test("Parse valid XLSX", False, f"Expected 200, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        
        # Check structure (same as CSV)
        if not data.get('ok'):
            print_test("Parse valid XLSX", False, f"Response ok=false: {data}")
            return False
        
        rows = data.get('rows', [])
        errors = data.get('errors', [])
        total = data.get('total', 0)
        
        # Should have 2 valid rows
        if len(rows) != 2:
            print_test("Parse valid XLSX - row count", False, f"Expected 2 valid rows, got {len(rows)}")
            return False
        
        # Should have 2 errors
        if len(errors) != 2:
            print_test("Parse valid XLSX - error count", False, f"Expected 2 errors, got {len(errors)}: {errors}")
            return False
        
        # Check total
        if total != 2:
            print_test("Parse valid XLSX - total", False, f"Expected total=2, got {total}")
            return False
        
        print_test("Parse valid XLSX", True, f"Valid rows: {len(rows)}, Errors: {len(errors)}, Total: {total}")
        print(f"  XLSX parsed identically to CSV")
        return True
        
    except Exception as e:
        print_test("Parse valid XLSX", False, f"Exception: {str(e)}")
        return False

def test_commit_unauthenticated():
    """Test 3a: POST /api/products/bulk without auth -> 401"""
    print("\n" + "="*80)
    print("TEST 3a: Commit - Unauthenticated (401)")
    print("="*80)
    
    try:
        payload = {
            "rows": [
                {"name": "Test Product", "sku": "TEST-001", "category": "Sports Shoes", "mrp": 499}
            ]
        }
        
        resp = requests.post(f"{API_BASE}/products/bulk", json=payload, timeout=10)
        
        if resp.status_code == 401:
            print_test("Commit unauthenticated", True, f"Correctly rejected with 401")
            return True
        else:
            print_test("Commit unauthenticated", False, f"Expected 401, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Commit unauthenticated", False, f"Exception: {str(e)}")
        return False

def test_commit_wrong_role():
    """Test 3b: POST /api/products/bulk as retailer -> 403"""
    print("\n" + "="*80)
    print("TEST 3b: Commit - Wrong Role (403)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as retailer
        if not login(session, RETAILER):
            print_test("Commit wrong role", False, "Failed to login as retailer")
            return False
        
        payload = {
            "rows": [
                {"name": "Test Product", "sku": "TEST-001", "category": "Sports Shoes", "mrp": 499}
            ]
        }
        
        resp = session.post(f"{API_BASE}/products/bulk", json=payload, timeout=10)
        
        if resp.status_code == 403:
            data = resp.json()
            print_test("Commit wrong role", True, f"Correctly rejected with 403: {data.get('error')}")
            return True
        else:
            print_test("Commit wrong role", False, f"Expected 403, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Commit wrong role", False, f"Exception: {str(e)}")
        return False

def test_commit_empty_rows():
    """Test 3c: POST /api/products/bulk with empty rows -> 400"""
    print("\n" + "="*80)
    print("TEST 3c: Commit - Empty Rows (400)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Commit empty rows", False, "Failed to login as manufacturer")
            return False
        
        payload = {"rows": []}
        
        resp = session.post(f"{API_BASE}/products/bulk", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            error = data.get('error', '')
            if 'no rows' in error.lower():
                print_test("Commit empty rows", True, f"Correctly rejected with 400: {error}")
                return True
            else:
                print_test("Commit empty rows", False, f"Got 400 but wrong error: {error}")
                return False
        else:
            print_test("Commit empty rows", False, f"Expected 400, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Commit empty rows", False, f"Exception: {str(e)}")
        return False

def test_commit_too_many_rows():
    """Test 3d: POST /api/products/bulk with >500 rows -> 400"""
    print("\n" + "="*80)
    print("TEST 3d: Commit - Too Many Rows (400)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Commit too many rows", False, "Failed to login as manufacturer")
            return False
        
        # Create 501 rows
        rows = []
        for i in range(501):
            rows.append({
                "name": f"Product {i}",
                "sku": f"PROD-{i:04d}",
                "category": "Sports Shoes",
                "mrp": 499
            })
        
        payload = {"rows": rows}
        
        resp = session.post(f"{API_BASE}/products/bulk", json=payload, timeout=10)
        
        if resp.status_code == 400:
            data = resp.json()
            error = data.get('error', '')
            if '500' in error:
                print_test("Commit too many rows", True, f"Correctly rejected with 400: {error}")
                return True
            else:
                print_test("Commit too many rows", False, f"Got 400 but wrong error: {error}")
                return False
        else:
            print_test("Commit too many rows", False, f"Expected 400, got {resp.status_code}: {resp.text}")
            return False
            
    except Exception as e:
        print_test("Commit too many rows", False, f"Exception: {str(e)}")
        return False

def test_commit_partial_success():
    """Test 3e: POST /api/products/bulk with mixed valid/invalid rows -> 201 partial success"""
    print("\n" + "="*80)
    print("TEST 3e: Commit - Partial Success (201)")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Commit partial success", False, "Failed to login as manufacturer")
            return False
        
        # Mix of valid and invalid rows
        payload = {
            "rows": [
                {
                    "name": "Bulk Runner Pro",
                    "sku": "BULK-RUN-001",
                    "category": "Sports Shoes",
                    "gender": "Men",
                    "mrp": 499,
                    "material": "Mesh",
                    "colors": "White,Black",
                    "sizes": "7,8,9",
                    "dispatch": "3 days",
                    "description": "Nice runner from bulk upload"
                },
                {
                    "name": "Missing Category Product",
                    "sku": "BAD-001",
                    "category": "",  # Invalid: empty category
                    "mrp": 100
                }
            ]
        }
        
        resp = session.post(f"{API_BASE}/products/bulk", json=payload, timeout=10)
        
        if resp.status_code != 201:
            print_test("Commit partial success", False, f"Expected 201, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        
        if not data.get('ok'):
            print_test("Commit partial success", False, f"Response ok=false: {data}")
            return False
        
        created = data.get('created', 0)
        failed = data.get('failed', [])
        total = data.get('total', 0)
        
        # Should have 1 created, 1 failed
        if created != 1:
            print_test("Commit partial success - created", False, f"Expected 1 created, got {created}")
            return False
        
        if len(failed) != 1:
            print_test("Commit partial success - failed", False, f"Expected 1 failed, got {len(failed)}: {failed}")
            return False
        
        # Check failed row details
        failed_row = failed[0]
        if failed_row.get('row') != 2:
            print_test("Commit partial success - failed row", False, f"Expected row 2 to fail, got row {failed_row.get('row')}")
            return False
        
        if 'category' not in failed_row.get('error', '').lower():
            print_test("Commit partial success - error message", False, f"Expected category error, got: {failed_row.get('error')}")
            return False
        
        if total != 2:
            print_test("Commit partial success - total", False, f"Expected total=2, got {total}")
            return False
        
        print_test("Commit partial success", True, f"Created: {created}, Failed: {len(failed)}, Total: {total}")
        print(f"  Failed row: {failed_row}")
        return True
        
    except Exception as e:
        print_test("Commit partial success", False, f"Exception: {str(e)}")
        return False

def test_verify_product_in_mine():
    """Test 3f: Verify created product appears in GET /api/products/mine"""
    print("\n" + "="*80)
    print("TEST 3f: Verify Product in /api/products/mine")
    print("="*80)
    
    session = requests.Session()
    try:
        # Login as manufacturer
        if not login(session, MANUFACTURER):
            print_test("Verify product in mine", False, "Failed to login as manufacturer")
            return False
        
        # Get manufacturer's products
        resp = session.get(f"{API_BASE}/products/mine", timeout=10)
        
        if resp.status_code != 200:
            print_test("Verify product in mine", False, f"Expected 200, got {resp.status_code}: {resp.text}")
            return False
        
        data = resp.json()
        products = data.get('products', [])
        
        if len(products) == 0:
            print_test("Verify product in mine", False, "No products found")
            return False
        
        # Find the product we created in previous test
        bulk_product = None
        for p in products:
            if p.get('name') == 'Bulk Runner Pro':
                bulk_product = p
                break
        
        if not bulk_product:
            print_test("Verify product in mine", False, "Bulk Runner Pro not found in products")
            return False
        
        # Verify SKU is uppercased
        sku = bulk_product.get('sku', '')
        if sku != 'BULK-RUN-001':
            print_test("Verify product SKU", False, f"Expected SKU 'BULK-RUN-001', got '{sku}'")
            return False
        
        # Verify slug is generated
        slug = bulk_product.get('slug', '')
        if not slug or 'bulk-runner-pro' not in slug:
            print_test("Verify product slug", False, f"Expected slug containing 'bulk-runner-pro', got '{slug}'")
            return False
        
        # Verify manufacturer.id matches session userId
        manufacturer = bulk_product.get('manufacturer', {})
        manufacturer_id = manufacturer.get('id', '')
        if not manufacturer_id:
            print_test("Verify manufacturer.id", False, "manufacturer.id is missing")
            return False
        
        # Get current user to compare
        me_resp = session.get(f"{API_BASE}/auth/me", timeout=10)
        if me_resp.status_code == 200:
            me_data = me_resp.json()
            user_id = me_data.get('user', {}).get('id', '')
            if manufacturer_id != user_id:
                print_test("Verify manufacturer.id", False, f"manufacturer.id '{manufacturer_id}' != userId '{user_id}'")
                return False
        
        print_test("Verify product in mine", True, f"Product found with correct SKU, slug, and manufacturer.id")
        print(f"  Product: {bulk_product.get('name')}")
        print(f"  SKU: {sku} (uppercased)")
        print(f"  Slug: {slug}")
        print(f"  Manufacturer: {manufacturer.get('name')} (id: {manufacturer_id})")
        return True
        
    except Exception as e:
        print_test("Verify product in mine", False, f"Exception: {str(e)}")
        return False

def main():
    """Run all tests"""
    print("\n" + "="*80)
    print("BULK PRODUCT UPLOAD BACKEND TESTS - Sprint 3.3")
    print("="*80)
    print(f"Base URL: {BASE_URL}")
    print(f"API Base: {API_BASE}")
    
    results = []
    
    # Template tests
    results.append(("Template Download", test_template_download()))
    
    # Parse tests
    results.append(("Parse - Unauthenticated", test_parse_unauthenticated()))
    results.append(("Parse - Wrong Role", test_parse_wrong_role()))
    results.append(("Parse - No File", test_parse_no_file()))
    results.append(("Parse - Wrong Extension", test_parse_wrong_extension()))
    results.append(("Parse - Valid CSV", test_parse_valid_csv()))
    results.append(("Parse - Valid XLSX", test_parse_valid_xlsx()))
    
    # Commit tests
    results.append(("Commit - Unauthenticated", test_commit_unauthenticated()))
    results.append(("Commit - Wrong Role", test_commit_wrong_role()))
    results.append(("Commit - Empty Rows", test_commit_empty_rows()))
    results.append(("Commit - Too Many Rows", test_commit_too_many_rows()))
    results.append(("Commit - Partial Success", test_commit_partial_success()))
    results.append(("Verify Product in Mine", test_verify_product_in_mine()))
    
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
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
