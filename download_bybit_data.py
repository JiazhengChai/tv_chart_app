#!/usr/bin/env python3
"""
Bybit Data Downloader

This script downloads historical cryptocurrency data from Bybit
and saves it in a format compatible with your TradingView chart app.

Usage:
    python download_bybit_data.py BTCUSDT 1 1000
    
    Arguments:
        1. symbol (e.g., BTCUSDT, ETHUSDT)
        2. interval (1, 5, 15, 60, 240, D)
        3. limit (number of candles, max 1000)

Requirements:
    pip install requests

Output:
    Creates a JSON file in public/data/ folder
"""

import sys
import json
import requests
from datetime import datetime

def download_bybit_data(symbol, interval, limit=1000):
    """
    Download historical kline data from Bybit
    """
    url = "https://api.bybit.com/v5/market/kline"
    
    params = {
        "category": "linear",
        "symbol": symbol,
        "interval": interval,
        "limit": limit
    }
    
    print(f"📡 Downloading {limit} candles for {symbol} ({interval} min)...")
    
    try:
        response = requests.get(url, params=params)
        response.raise_for_status()
        
        data = response.json()
        
        if data["retCode"] != 0:
            print(f"❌ Error: {data['retMsg']}")
            return None
        
        # Convert Bybit format to our format
        candles = []
        for item in data["result"]["list"]:
            candles.append({
                "time": int(item[0]) // 1000,  # Convert ms to seconds
                "open": float(item[1]),
                "high": float(item[2]),
                "low": float(item[3]),
                "close": float(item[4]),
                "volume": float(item[5])
            })
        
        # Bybit returns newest first, so reverse
        candles.reverse()
        
        print(f"✅ Downloaded {len(candles)} candles")
        
        # Print first and last candle for verification
        if candles:
            first_time = datetime.fromtimestamp(candles[0]["time"])
            last_time = datetime.fromtimestamp(candles[-1]["time"])
            print(f"📅 Date range: {first_time} to {last_time}")
            print(f"💰 Price range: ${candles[0]['open']:.2f} - ${candles[-1]['close']:.2f}")
        
        return candles
        
    except requests.exceptions.RequestException as e:
        print(f"❌ Network error: {e}")
        return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

def save_to_file(candles, filename):
    """
    Save candles to JSON file
    """
    filepath = f"public/data/{filename}"
    
    try:
        with open(filepath, 'w') as f:
            json.dump(candles, f, indent=2)
        
        print(f"💾 Saved to {filepath}")
        print(f"📊 File size: {len(json.dumps(candles)) / 1024:.1f} KB")
        return True
        
    except Exception as e:
        print(f"❌ Failed to save file: {e}")
        return False

def main():
    # Parse command line arguments
    if len(sys.argv) < 3:
        print("Usage: python download_bybit_data.py <symbol> <interval> [limit]")
        print("\nExamples:")
        print("  python download_bybit_data.py BTCUSDT 1 1000")
        print("  python download_bybit_data.py ETHUSDT 5 500")
        print("  python download_bybit_data.py SOLUSDT D 200")
        print("\nIntervals: 1, 5, 15, 60, 240, D")
        sys.exit(1)
    
    symbol = sys.argv[1]
    interval = sys.argv[2]
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
    
    # Download data
    candles = download_bybit_data(symbol, interval, limit)
    
    if not candles:
        print("❌ Failed to download data")
        sys.exit(1)
    
    # Generate filename
    # Remove USDT suffix for cleaner names (BTCUSDT -> BTC)
    clean_symbol = symbol.replace('USDT', '').replace('USD', '')
    filename = f"{clean_symbol}USD.json"
    
    # Save to file
    if save_to_file(candles, filename):
        print(f"\n✨ Success! Use symbol '{clean_symbol}USD' in your app")
    else:
        sys.exit(1)

if __name__ == "__main__":
    main()
