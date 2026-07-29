#!/usr/bin/env python3
"""
Investigate PDF determinism issue - download PDF twice and analyze differences
"""

import requests
import os

BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://vendor-marketplace-221.preview.emergentagent.com')
API_BASE = f"{BASE_URL}/api"

RETAILER_EMAIL = "demo@procur.in"
RETAILER_PASSWORD = "Demo@2026"

def login(email, password):
    session = requests.Session()
    resp = session.post(f"{API_BASE}/auth/login", json={"email": email, "password": password}, timeout=10)
    if resp.status_code == 200 and resp.json().get('ok'):
        return session
    return None

def main():
    print("Investigating PDF determinism issue...")
    
    # Login
    session = login(RETAILER_EMAIL, RETAILER_PASSWORD)
    if not session:
        print("Failed to login")
        return
    
    # Get order
    resp = session.get(f"{API_BASE}/orders", timeout=10)
    orders = resp.json().get('orders', [])
    if not orders:
        print("No orders found")
        return
    
    order_id = orders[0]['id']
    print(f"Using order: {order_id}")
    
    # Download PDF twice
    invoice_url = f"{API_BASE}/orders/{order_id}/invoice"
    
    print("\nDownloading PDF #1...")
    resp1 = session.get(invoice_url, timeout=30)
    pdf1 = resp1.content
    
    print("Downloading PDF #2...")
    resp2 = session.get(invoice_url, timeout=30)
    pdf2 = resp2.content
    
    print(f"\nPDF #1: {len(pdf1)} bytes")
    print(f"PDF #2: {len(pdf2)} bytes")
    
    if pdf1 == pdf2:
        print("\n✅ PDFs are identical!")
        return
    
    print("\n❌ PDFs differ")
    
    # Find all differences
    differences = []
    for i in range(min(len(pdf1), len(pdf2))):
        if pdf1[i] != pdf2[i]:
            differences.append(i)
    
    print(f"\nTotal differences: {len(differences)} bytes")
    print(f"First 10 differences at byte positions: {differences[:10]}")
    
    # Show context around first difference
    if differences:
        pos = differences[0]
        start = max(0, pos - 50)
        end = min(len(pdf1), pos + 50)
        
        print(f"\nContext around first difference (byte {pos}):")
        print(f"PDF #1: {repr(pdf1[start:end])}")
        print(f"PDF #2: {repr(pdf2[start:end])}")
        
        # Try to decode as text
        try:
            print(f"\nAs text:")
            print(f"PDF #1: {pdf1[start:end].decode('latin-1')}")
            print(f"PDF #2: {pdf2[start:end].decode('latin-1')}")
        except Exception:
            pass
    
    # Check if differences are near the end (metadata area)
    if differences and differences[0] > len(pdf1) * 0.95:
        print(f"\n⚠️  Differences are near the end of the file (>95% through)")
        print("This is likely PDF metadata (creation date, ID, etc.) which is expected to vary")

if __name__ == "__main__":
    main()
