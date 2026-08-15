#!/usr/bin/env python3
"""
Backend test for Offers Landing Page feature
Tests:
A) Auth: GET/PUT /api/admin/offers-page without session → 403. With retailer session → 403. With super admin → 200.
B) As super admin, PUT a config with valid data
C) PUT validation failures: offerPrice 0 or negative → 400; unknown sku → 400; duplicate skus → 400.
D) Public GET /api/offers-page anonymous vs logged-in retailer (security check for offerPrice/originalPrice)
E) As retailer, POST /api/orders with source:'offers'
F) Control test: POST /api/orders WITHOUT source field
G) Disable the page and verify offers no longer apply
H) Cleanup
"""
import requests
import json
import sys

BASE_URL = "https://vendor-marketplace-221.preview.emergentagent.com/api"

# Credentials
SUPER_ADMIN = {"username": "stupidsid", "password": "NYE@2022"}
RETAILER = {"email": "demo@procur.in", "password": "Demo@2026"}

def print_test(name, passed, details=""):
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {name}")
    if details:
        print(f"   {details}")

def test_a_auth():
    """Test A: Authentication and authorization for admin endpoints"""
    print("\n=== TEST A: Authentication & Authorization ===")
    
    # A1: GET without session → 403
    try:
        r = requests.get(f"{BASE_URL}/admin/offers-page")
        passed = r.status_code == 403
        print_test("A1: GET /api/admin/offers-page without session → 403", passed, f"Status: {r.status_code}")
    except Exception as e:
        print_test("A1: GET /api/admin/offers-page without session → 403", False, f"Error: {e}")
    
    # A2: PUT without session → 403
    try:
        r = requests.put(f"{BASE_URL}/admin/offers-page", json={"enabled": True})
        passed = r.status_code == 403
        print_test("A2: PUT /api/admin/offers-page without session → 403", passed, f"Status: {r.status_code}")
    except Exception as e:
        print_test("A2: PUT /api/admin/offers-page without session → 403", False, f"Error: {e}")
    
    # A3: Login as retailer and try to access admin endpoint
    retailer_session = None
    try:
        retailer_session = requests.Session()
        r = retailer_session.post(f"{BASE_URL}/auth/login", json=RETAILER)
        if r.status_code != 200:
            print_test("A3: Retailer login", False, f"Login failed: {r.status_code}, body: {r.text[:200]}")
        else:
            print_test("A3: Retailer login successful", True, f"Status: {r.status_code}")
        
        r = retailer_session.get(f"{BASE_URL}/admin/offers-page")
        passed = r.status_code == 403
        print_test("A4: GET /api/admin/offers-page with retailer session → 403", passed, f"Status: {r.status_code}")
        
        r = retailer_session.put(f"{BASE_URL}/admin/offers-page", json={"enabled": True})
        passed = r.status_code == 403
        print_test("A5: PUT /api/admin/offers-page with retailer session → 403", passed, f"Status: {r.status_code}")
    except Exception as e:
        print_test("A3-A5: Retailer auth tests", False, f"Error: {e}")
    
    # A6: Login as super admin and access endpoint
    admin_session = None
    try:
        admin_session = requests.Session()
        r = admin_session.post(f"{BASE_URL}/admin/auth/login", json=SUPER_ADMIN)
        if r.status_code != 200:
            print_test("A6: Super admin login", False, f"Login failed: {r.status_code}, body: {r.text[:200]}")
        else:
            print_test("A6: Super admin login successful", True, f"Status: {r.status_code}")
        
        r = admin_session.get(f"{BASE_URL}/admin/offers-page")
        passed = r.status_code == 200
        print_test("A7: GET /api/admin/offers-page with super admin → 200", passed, f"Status: {r.status_code}")
    except Exception as e:
        print_test("A6-A7: Super admin auth test", False, f"Error: {e}")
    
    return admin_session, retailer_session

def test_b_valid_config(admin_session):
    """Test B: PUT a valid config as super admin"""
    print("\n=== TEST B: Valid Config ===")
    
    if not admin_session:
        print_test("B: Skipped - no admin session", False)
        return False
    
    try:
        config = {
            "enabled": True,
            "title": "Test Offer",
            "subtitle": "Test subtitle",
            "heroBanner": {
                "image": "https://example.com/hero.jpg",
                "categorySlug": "sports-shoes"
            },
            "smallBanners": [
                {"image": "https://example.com/small1.jpg", "categorySlug": "casual-shoes"},
                {"image": "https://example.com/small2.jpg", "categorySlug": "formal-shoes"}
            ],
            "products": [
                {"sku": "DEMO1010", "offerPrice": 500}
            ]
        }
        
        r = admin_session.put(f"{BASE_URL}/admin/offers-page", json=config)
        passed = r.status_code == 200
        data = r.json() if r.status_code == 200 else {}
        
        if passed and data.get("ok"):
            saved_config = data.get("config", {})
            checks = [
                saved_config.get("enabled") == True,
                saved_config.get("title") == "Test Offer",
                len(saved_config.get("products", [])) == 1,
                saved_config.get("products", [{}])[0].get("sku") == "DEMO1010",
                saved_config.get("products", [{}])[0].get("offerPrice") == 500
            ]
            passed = all(checks)
            print_test("B1: PUT valid config → 200 with correct data", passed, 
                      f"Status: {r.status_code}, enabled: {saved_config.get('enabled')}, products: {len(saved_config.get('products', []))}")
        else:
            print_test("B1: PUT valid config → 200", False, f"Status: {r.status_code}, body: {r.text[:200]}")
            return False
        
        # B2: GET to confirm persistence
        r = admin_session.get(f"{BASE_URL}/admin/offers-page")
        data = r.json()
        config_data = data.get("config", {})
        passed = (r.status_code == 200 and 
                 config_data.get("enabled") == True and
                 config_data.get("title") == "Test Offer" and
                 len(config_data.get("products", [])) == 1)
        print_test("B2: GET confirms persistence", passed, 
                  f"Status: {r.status_code}, enabled: {config_data.get('enabled')}, products: {len(config_data.get('products', []))}")
        
        return True
    except Exception as e:
        print_test("B: Valid config test", False, f"Error: {e}")
        return False

def test_c_validation(admin_session):
    """Test C: PUT validation failures"""
    print("\n=== TEST C: Validation Failures ===")
    
    if not admin_session:
        print_test("C: Skipped - no admin session", False)
        return
    
    # C1: offerPrice 0
    try:
        config = {
            "enabled": True,
            "products": [{"sku": "DEMO1010", "offerPrice": 0}]
        }
        r = admin_session.put(f"{BASE_URL}/admin/offers-page", json=config)
        passed = r.status_code == 400
        print_test("C1: offerPrice 0 → 400", passed, f"Status: {r.status_code}, body: {r.text[:100]}")
    except Exception as e:
        print_test("C1: offerPrice 0 validation", False, f"Error: {e}")
    
    # C2: offerPrice negative
    try:
        config = {
            "enabled": True,
            "products": [{"sku": "DEMO1010", "offerPrice": -100}]
        }
        r = admin_session.put(f"{BASE_URL}/admin/offers-page", json=config)
        passed = r.status_code == 400
        print_test("C2: offerPrice negative → 400", passed, f"Status: {r.status_code}, body: {r.text[:100]}")
    except Exception as e:
        print_test("C2: offerPrice negative validation", False, f"Error: {e}")
    
    # C3: unknown SKU
    try:
        config = {
            "enabled": True,
            "products": [{"sku": "NOPE-XXX", "offerPrice": 500}]
        }
        r = admin_session.put(f"{BASE_URL}/admin/offers-page", json=config)
        passed = r.status_code == 400
        error_msg = r.json().get("error", "") if r.status_code == 400 else ""
        print_test("C3: unknown SKU → 400", passed, f"Status: {r.status_code}, error: {error_msg[:100]}")
    except Exception as e:
        print_test("C3: unknown SKU validation", False, f"Error: {e}")
    
    # C4: duplicate SKUs
    try:
        config = {
            "enabled": True,
            "products": [
                {"sku": "DEMO1010", "offerPrice": 500},
                {"sku": "DEMO1010", "offerPrice": 600}
            ]
        }
        r = admin_session.put(f"{BASE_URL}/admin/offers-page", json=config)
        passed = r.status_code == 400
        error_msg = r.json().get("error", "") if r.status_code == 400 else ""
        print_test("C4: duplicate SKUs → 400", passed, f"Status: {r.status_code}, error: {error_msg[:100]}")
    except Exception as e:
        print_test("C4: duplicate SKUs validation", False, f"Error: {e}")

def test_d_public_endpoint(retailer_session):
    """Test D: Public GET /api/offers-page - anonymous vs logged-in"""
    print("\n=== TEST D: Public Endpoint Security ===")
    
    # D1: Anonymous request
    try:
        r = requests.get(f"{BASE_URL}/offers-page")
        data = r.json()
        page = data.get("page", {})
        
        passed = r.status_code == 200 and page.get("enabled") == True
        print_test("D1: Anonymous GET → 200 with enabled page", passed, 
                  f"Status: {r.status_code}, enabled: {page.get('enabled')}")
        
        # Check that products exist but NO offerPrice/originalPrice
        products = page.get("products", [])
        if len(products) > 0:
            prod = products[0]
            has_sku = "sku" in prod
            has_name = "name" in prod
            has_discount = "discountPct" in prod
            has_offer_price = "offerPrice" in prod
            has_original_price = "originalPrice" in prod
            
            passed = has_sku and has_name and has_discount and not has_offer_price and not has_original_price
            print_test("D2: Anonymous - products have sku, name, discountPct but NO offerPrice/originalPrice", 
                      passed, 
                      f"sku: {has_sku}, name: {has_name}, discountPct: {has_discount}, offerPrice: {has_offer_price}, originalPrice: {has_original_price}")
        else:
            print_test("D2: Anonymous - products check", False, "No products in response")
    except Exception as e:
        print_test("D1-D2: Anonymous public endpoint", False, f"Error: {e}")
    
    # D3: Logged-in retailer request
    if not retailer_session:
        print_test("D3-D4: Skipped - no retailer session", False)
        return
    
    try:
        r = retailer_session.get(f"{BASE_URL}/offers-page")
        data = r.json()
        page = data.get("page", {})
        
        passed = r.status_code == 200 and page.get("enabled") == True
        print_test("D3: Retailer GET → 200 with enabled page", passed, 
                  f"Status: {r.status_code}, enabled: {page.get('enabled')}")
        
        # Check that products have offerPrice and originalPrice
        products = page.get("products", [])
        if len(products) > 0:
            prod = products[0]
            has_offer_price = "offerPrice" in prod
            has_original_price = "originalPrice" in prod
            offer_price_value = prod.get("offerPrice")
            
            passed = has_offer_price and has_original_price and offer_price_value == 500
            print_test("D4: Retailer - products have offerPrice=500 and originalPrice", 
                      passed, 
                      f"offerPrice: {offer_price_value}, originalPrice: {prod.get('originalPrice')}")
        else:
            print_test("D4: Retailer - products check", False, "No products in response")
    except Exception as e:
        print_test("D3-D4: Retailer public endpoint", False, f"Error: {e}")

def test_e_order_with_offers(retailer_session):
    """Test E: POST /api/orders with source:'offers'"""
    print("\n=== TEST E: Order with source:'offers' ===")
    
    if not retailer_session:
        print_test("E: Skipped - no retailer session", False)
        return None
    
    try:
        order_data = {
            "source": "offers",
            "paymentMethod": "cod",
            "items": [
                {
                    "sku": "DEMO1010",
                    "name": "Runnign Shoes Premium",
                    "quantity": 16,
                    "pairsPerCarton": 16
                }
            ],
            "address": {
                "fullName": "Test Buyer",
                "email": "demo@procur.in",
                "mobile": "9876543210",
                "address": "12 Test Street",
                "city": "Agra",
                "state": "Uttar Pradesh",
                "pincode": "282001"
            }
        }
        
        r = retailer_session.post(f"{BASE_URL}/orders", json=order_data)
        
        if r.status_code != 201:
            print_test("E1: POST /api/orders with source:'offers'", False, 
                      f"Status: {r.status_code}, body: {r.text[:200]}")
            return None
        
        data = r.json()
        order = data.get("order", {})
        
        # Check order.ok and order.source
        passed = data.get("ok") and order.get("source") == "offers"
        print_test("E1: Order created with source='offers'", passed, 
                  f"ok: {data.get('ok')}, source: {order.get('source')}")
        
        # Check item pricing
        items = order.get("items", [])
        if len(items) > 0:
            item = items[0]
            mrp = item.get("mrp")
            offer_applied = item.get("offerApplied")
            
            passed = mrp == 500 and offer_applied == True
            print_test("E2: Item mrp=500 and offerApplied=true", passed, 
                      f"mrp: {mrp}, offerApplied: {offer_applied}")
        else:
            print_test("E2: Item check", False, "No items in order")
        
        # Check totals
        totals = order.get("totals", {})
        subtotal = totals.get("subtotal")
        gst = totals.get("gst")
        total = totals.get("total")
        
        # subtotal = 500 * 16 = 8000
        # gst = 8000 * 0.18 = 1440
        # platformFee = 49, handlingFee = 9
        # total = 8000 + 1440 + 49 + 9 = 9498
        expected_subtotal = 8000
        expected_gst = 1440
        expected_total = 9498
        
        passed = subtotal == expected_subtotal and gst == expected_gst and total == expected_total
        print_test("E3: Totals correct (subtotal=8000, gst=1440, total=9498)", passed, 
                  f"subtotal: {subtotal}, gst: {gst}, total: {total}")
        
        return order.get("id")
    except Exception as e:
        print_test("E: Order with offers", False, f"Error: {e}")
        return None

def test_f_order_without_source(retailer_session):
    """Test F: POST /api/orders WITHOUT source field (control test)"""
    print("\n=== TEST F: Order WITHOUT source field (control) ===")
    
    if not retailer_session:
        print_test("F: Skipped - no retailer session", False)
        return
    
    try:
        # First, get the normal retail price for DEMO1010
        # mrp = 599, retailerPrice = 599 * 1.2 = 718.8 → 719
        expected_retail_price = 719
        
        order_data = {
            "paymentMethod": "cod",
            "items": [
                {
                    "sku": "DEMO1010",
                    "name": "Runnign Shoes Premium",
                    "quantity": 16,
                    "pairsPerCarton": 16
                }
            ],
            "address": {
                "fullName": "Test Buyer",
                "email": "demo@procur.in",
                "mobile": "9876543210",
                "address": "12 Test Street",
                "city": "Agra",
                "state": "Uttar Pradesh",
                "pincode": "282001"
            }
        }
        
        r = retailer_session.post(f"{BASE_URL}/orders", json=order_data)
        
        if r.status_code != 201:
            print_test("F1: POST /api/orders without source", False, 
                      f"Status: {r.status_code}, body: {r.text[:200]}")
            return
        
        data = r.json()
        order = data.get("order", {})
        
        # Check that source is 'marketplace' (default)
        passed = order.get("source") == "marketplace"
        print_test("F1: Order source='marketplace' (default)", passed, 
                  f"source: {order.get('source')}")
        
        # Check item pricing - should be normal retail price, NOT offer price
        items = order.get("items", [])
        if len(items) > 0:
            item = items[0]
            mrp = item.get("mrp")
            offer_applied = item.get("offerApplied")
            
            # mrp should be retail price (719), not offer price (500)
            passed = mrp == expected_retail_price and not offer_applied
            print_test("F2: Item uses normal retail price (719), NOT offer price", passed, 
                      f"mrp: {mrp}, offerApplied: {offer_applied}, expected: {expected_retail_price}")
        else:
            print_test("F2: Item check", False, "No items in order")
    except Exception as e:
        print_test("F: Order without source", False, f"Error: {e}")

def test_g_disable_offers(admin_session, retailer_session):
    """Test G: Disable the page and verify offers no longer apply"""
    print("\n=== TEST G: Disable Offers Page ===")
    
    if not admin_session:
        print_test("G: Skipped - no admin session", False)
        return
    
    try:
        # G1: Disable the offers page
        config = {
            "enabled": False,
            "title": "Test Offer",
            "products": [{"sku": "DEMO1010", "offerPrice": 500}]
        }
        
        r = admin_session.put(f"{BASE_URL}/admin/offers-page", json=config)
        passed = r.status_code == 200 and r.json().get("ok")
        print_test("G1: PUT enabled=false → 200", passed, f"Status: {r.status_code}")
        
        # G2: Public GET should show enabled=false
        r = requests.get(f"{BASE_URL}/offers-page")
        data = r.json()
        page = data.get("page", {})
        
        passed = page.get("enabled") == False
        print_test("G2: Public GET shows page.enabled=false", passed, 
                  f"enabled: {page.get('enabled')}")
        
        # G3: Try to place order with source:'offers' - should use normal price
        if retailer_session:
            order_data = {
                "source": "offers",
                "paymentMethod": "cod",
                "items": [
                    {
                        "sku": "DEMO1010",
                        "name": "Runnign Shoes Premium",
                        "quantity": 16,
                        "pairsPerCarton": 16
                    }
                ],
                "address": {
                    "fullName": "Test Buyer",
                    "email": "demo@procur.in",
                    "mobile": "9876543210",
                    "address": "12 Test Street",
                    "city": "Agra",
                    "state": "Uttar Pradesh",
                    "pincode": "282001"
                }
            }
            
            r = retailer_session.post(f"{BASE_URL}/orders", json=order_data)
            
            if r.status_code == 201:
                data = r.json()
                order = data.get("order", {})
                items = order.get("items", [])
                
                if len(items) > 0:
                    item = items[0]
                    mrp = item.get("mrp")
                    offer_applied = item.get("offerApplied")
                    
                    # Should use normal retail price (719), not offer price (500)
                    expected_retail_price = 719
                    passed = mrp == expected_retail_price and not offer_applied
                    print_test("G3: Order with source:'offers' uses normal price when disabled", passed, 
                              f"mrp: {mrp}, offerApplied: {offer_applied}, expected: {expected_retail_price}")
                else:
                    print_test("G3: Order item check", False, "No items in order")
            else:
                print_test("G3: Order placement", False, f"Status: {r.status_code}")
    except Exception as e:
        print_test("G: Disable offers test", False, f"Error: {e}")

def main():
    print("=" * 60)
    print("OFFERS LANDING PAGE BACKEND TEST")
    print("=" * 60)
    
    # Test A: Auth
    admin_session, retailer_session = test_a_auth()
    
    # Test B: Valid config
    test_b_valid_config(admin_session)
    
    # Test C: Validation
    test_c_validation(admin_session)
    
    # Test D: Public endpoint
    test_d_public_endpoint(retailer_session)
    
    # Test E: Order with offers
    test_e_order_with_offers(retailer_session)
    
    # Test F: Order without source
    test_f_order_without_source(retailer_session)
    
    # Test G: Disable offers
    test_g_disable_offers(admin_session, retailer_session)
    
    print("\n" + "=" * 60)
    print("TEST COMPLETE")
    print("=" * 60)

if __name__ == "__main__":
    main()
