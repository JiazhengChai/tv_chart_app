#!/usr/bin/env python3
"""
Test script to verify the prediction server is working correctly
Run this after starting the prediction server to test all endpoints
"""

import requests
import json
import time

BASE_URL = 'http://localhost:5000/api'

# Sample candle data for testing
SAMPLE_CANDLES = [
    {'time': 1000 + i*60, 'open': 100 + i*0.5, 'high': 105 + i*0.5, 
     'low': 99 + i*0.5, 'close': 103 + i*0.5, 'volume': 1000 + i*10}
    for i in range(100)
]

def test_health_check():
    """Test the health check endpoint"""
    print("\n🔍 Testing health check...")
    try:
        response = requests.get(f'{BASE_URL}/health')
        if response.ok:
            data = response.json()
            print(f"✓ Server is healthy: {data}")
            return True
        else:
            print(f"✗ Health check failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Could not connect to server: {e}")
        print("   Make sure the prediction server is running:")
        print("   npm run predict-server")
        return False

def test_train():
    """Test model training"""
    print("\n🎓 Testing model training...")
    try:
        payload = {
            'symbol': 'TEST',
            'candles': SAMPLE_CANDLES,
            'lookback': 20
        }
        response = requests.post(f'{BASE_URL}/train', json=payload)
        
        if response.ok:
            data = response.json()
            if data.get('success'):
                print(f"✓ Model trained successfully!")
                print(f"  Score: {data.get('score', 'N/A')}")
                print(f"  Samples: {data.get('samples', 'N/A')}")
                print(f"  Features: {len(data.get('features', []))}")
                return True
            else:
                print(f"✗ Training failed: {data.get('error')}")
                return False
        else:
            print(f"✗ Training request failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Training error: {e}")
        return False

def test_predict():
    """Test single prediction"""
    print("\n🔮 Testing single prediction...")
    try:
        payload = {
            'symbol': 'TEST',
            'candles': SAMPLE_CANDLES[-20:]  # Last 20 candles
        }
        response = requests.post(f'{BASE_URL}/predict', json=payload)
        
        if response.ok:
            data = response.json()
            if data.get('success'):
                print(f"✓ Prediction successful!")
                print(f"  Predicted price: {data.get('prediction')}")
                print(f"  Current price: {data.get('current_price')}")
                return True
            else:
                print(f"✗ Prediction failed: {data.get('error')}")
                return False
        else:
            print(f"✗ Prediction request failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Prediction error: {e}")
        return False

def test_batch_predict():
    """Test batch predictions"""
    print("\n📊 Testing batch predictions...")
    try:
        payload = {
            'symbol': 'TEST',
            'candles': SAMPLE_CANDLES,
            'lookback': 20
        }
        response = requests.post(f'{BASE_URL}/batch_predict', json=payload)
        
        if response.ok:
            data = response.json()
            if data.get('success'):
                predictions = data.get('predictions', [])
                print(f"✓ Batch prediction successful!")
                print(f"  Got {len(predictions)} predictions")
                if predictions:
                    print(f"  Sample prediction: {predictions[0]}")
                return True
            else:
                print(f"✗ Batch prediction failed: {data.get('error')}")
                return False
        else:
            print(f"✗ Batch prediction request failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Batch prediction error: {e}")
        return False

def main():
    print("=" * 60)
    print("  Python Prediction Server Test Suite")
    print("=" * 60)
    
    # Run tests
    results = []
    
    # 1. Health check
    results.append(('Health Check', test_health_check()))
    
    if not results[0][1]:
        print("\n❌ Server is not running. Please start it first:")
        print("   npm run predict-server")
        return
    
    time.sleep(0.5)
    
    # 2. Train model
    results.append(('Training', test_train()))
    time.sleep(0.5)
    
    # 3. Single prediction
    results.append(('Single Prediction', test_predict()))
    time.sleep(0.5)
    
    # 4. Batch prediction
    results.append(('Batch Prediction', test_batch_predict()))
    
    # Summary
    print("\n" + "=" * 60)
    print("  Test Results Summary")
    print("=" * 60)
    
    for test_name, passed in results:
        status = "✓ PASS" if passed else "✗ FAIL"
        print(f"{test_name:20} {status}")
    
    all_passed = all(result[1] for result in results)
    
    if all_passed:
        print("\n🎉 All tests passed! Your prediction server is working correctly.")
    else:
        print("\n⚠️  Some tests failed. Check the output above for details.")
    
    print("=" * 60)

if __name__ == '__main__':
    main()
