# Python sklearn Prediction Integration Guide

This guide shows you how to integrate Python machine learning models (sklearn) with your TradingView chart application, enabling real-time ML predictions displayed directly on your charts.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Setup Instructions](#setup-instructions)
3. [How It Works](#how-it-works)
4. [Usage Examples](#usage-examples)
5. [API Reference](#api-reference)
6. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### The Bridge Between Python and JavaScript

```
┌─────────────────────────────────────────────────────────────────┐
│                     Browser (JavaScript/TypeScript)              │
│  ┌──────────────┐     ┌────────────────┐    ┌────────────────┐ │
│  │  TradingView │────▶│ PredictionSvc  │───▶│  ML Indicator  │ │
│  │    Chart     │     │  (TypeScript)  │    │  (on chart)    │ │
│  └──────────────┘     └────────────────┘    └────────────────┘ │
│         │                      │                                 │
│         │                      │ HTTP/WebSocket                  │
└─────────┼──────────────────────┼─────────────────────────────────┘
          │                      │
          ▼                      ▼
┌─────────────────────────────────────────────────────────────────┐
│              Python Prediction Server (Flask)                    │
│  ┌──────────────┐     ┌────────────────┐    ┌────────────────┐ │
│  │   REST API   │     │  sklearn Model │    │  WebSocket     │ │
│  │  /train      │────▶│  (LinearReg)   │◀───│  (real-time)   │ │
│  │  /predict    │     │  + Features    │    │                │ │
│  │  /batch      │     └────────────────┘    └────────────────┘ │
│  └──────────────┘                                               │
└─────────────────────────────────────────────────────────────────┘
```

### Key Components

1. **Python Prediction Server** (`server/predictionServer.py`)
   - Flask web server with REST API and WebSocket support
   - sklearn machine learning models (Linear Regression with technical features)
   - Handles training, predictions, and real-time streaming

2. **TypeScript Prediction Service** (`src/services/predictionService.ts`)
   - Client-side service to communicate with Python server
   - Provides methods for training, getting predictions, and WebSocket streaming
   - Bridges JavaScript and Python seamlessly

3. **ML Prediction Indicator** (`src/indicators/mlPrediction.ts`)
   - Custom TradingView chart indicator
   - Displays predictions as a line overlay on the chart
   - Updates via cache mechanism

---

## Setup Instructions

### 1. Install Python Dependencies

First, ensure you have Python 3.8+ installed. Then install the required packages:

```bash
# Navigate to your project directory
cd /home/jzchai/tv_chart_app

# Install Python dependencies
pip install -r requirements.txt
```

The requirements include:
- `flask` - Web server framework
- `flask-cors` - Cross-origin resource sharing
- `flask-socketio` - WebSocket support
- `scikit-learn` - Machine learning library
- `pandas` - Data manipulation
- `numpy` - Numerical computing

### 2. Install JavaScript Dependencies

The socket.io-client package is already installed. If you need to reinstall:

```bash
npm install socket.io-client
```

### 3. Start the Servers

You need to run **two servers** simultaneously:

#### Terminal 1: Python Prediction Server

```bash
python server/predictionServer.py
```

You should see:
```
Starting ML Prediction Server on port 5000
Endpoints available:
  POST /api/train - Train model with historical data
  POST /api/predict - Get single prediction
  POST /api/batch_predict - Get historical predictions
  WebSocket /socket.io - Real-time predictions
```

#### Terminal 2: Vite Development Server

```bash
npm run dev
```

Or use the VS Code task: "npm: dev"

#### Terminal 3: Mock Data Server (Optional)

If you want to use mock streaming data:

```bash
npm run mock-server
```

Or use the VS Code task: "npm: mock-server"

---

## How It Works

### Step 1: Train the Model

Before you can get predictions, you must train the model with historical data:

```typescript
import { predictionService } from './services/predictionService'

// Assume you have historical candle data
const historicalCandles = [
  { time: 1234567890, open: 100, high: 105, low: 99, close: 103, volume: 1000 },
  { time: 1234567950, open: 103, high: 107, low: 102, close: 106, volume: 1200 },
  // ... more candles
]

// Train the model
const result = await predictionService.trainModel(
  'BTCUSD',           // symbol
  historicalCandles,  // historical data
  20                  // lookback period (how many candles to use for features)
)

if (result.success) {
  console.log('Model trained successfully!')
  console.log('R² Score:', result.score)
  console.log('Features used:', result.features)
} else {
  console.error('Training failed:', result.error)
}
```

### Step 2: Get Predictions

#### Option A: Single Prediction (Next Price)

```typescript
const recentCandles = historicalCandles.slice(-20) // Last 20 candles

const prediction = await predictionService.predict('BTCUSD', recentCandles)

if (prediction.success) {
  console.log('Predicted next price:', prediction.prediction)
  console.log('Current price:', prediction.current_price)
}
```

#### Option B: Batch Predictions (Historical)

Great for backtesting and visualization:

```typescript
const batchResult = await predictionService.batchPredict(
  'BTCUSD',
  historicalCandles,
  20  // lookback
)

if (batchResult.success) {
  console.log('Got predictions for', batchResult.predictions.length, 'points')
  
  // Display on chart using the indicator
  import { updateMlPredictionCache } from './indicators/mlPrediction'
  updateMlPredictionCache(batchResult.predictions)
}
```

### Step 3: Real-Time Streaming (WebSocket)

For live predictions that update as new candles arrive:

```typescript
// Connect to WebSocket
predictionService.connect(
  (prediction) => {
    console.log('New prediction:', prediction.prediction)
    console.log('At time:', prediction.time)
    // Update your chart here
  },
  (error) => {
    console.error('WebSocket error:', error)
  }
)

// Subscribe to predictions for a symbol
predictionService.subscribePredictions('BTCUSD', recentCandles)

// When new candle arrives, send it to get updated prediction
predictionService.updateCandle('BTCUSD', updatedRecentCandles)

// Clean up when done
predictionService.disconnect()
```

---

## Usage Examples

### Complete Example: Train and Display Predictions

```typescript
import { predictionService } from './services/predictionService'
import { updateMlPredictionCache } from './indicators/mlPrediction'
import type { Candle } from './types/trading'

async function setupPredictions(symbol: string, candles: Candle[]) {
  console.log('Step 1: Training model...')
  
  // Train the model
  const trainResult = await predictionService.trainModel(symbol, candles, 20)
  
  if (!trainResult.success) {
    console.error('Training failed:', trainResult.error)
    return
  }
  
  console.log(`✓ Model trained! R² Score: ${trainResult.score?.toFixed(4)}`)
  
  console.log('Step 2: Getting historical predictions...')
  
  // Get batch predictions
  const batchResult = await predictionService.batchPredict(symbol, candles, 20)
  
  if (!batchResult.success) {
    console.error('Batch prediction failed:', batchResult.error)
    return
  }
  
  console.log(`✓ Got ${batchResult.predictions?.length} predictions`)
  
  // Update the indicator cache to display on chart
  if (batchResult.predictions) {
    updateMlPredictionCache(batchResult.predictions)
    console.log('✓ Predictions displayed on chart!')
  }
  
  console.log('Step 3: Setting up real-time predictions...')
  
  // Connect for real-time updates
  predictionService.connect(
    (prediction) => {
      console.log(`Real-time prediction: ${prediction.prediction}`)
      
      // You can update a single point or re-fetch batch
      // depending on your UI needs
    },
    (error) => {
      console.error('Real-time error:', error)
    }
  )
  
  // Subscribe to predictions
  const recentCandles = candles.slice(-20)
  predictionService.subscribePredictions(symbol, recentCandles)
  
  console.log('✓ Real-time predictions active!')
}

// Use it
setupPredictions('BTCUSD', yourCandleData)
```

### Example: React Component with Predictions

```typescript
import { useEffect, useState } from 'react'
import { predictionService } from '../services/predictionService'
import { updateMlPredictionCache } from '../indicators/mlPrediction'

function PredictionPanel({ symbol, candles }) {
  const [status, setStatus] = useState('idle')
  const [score, setScore] = useState(null)
  const [latestPrediction, setLatestPrediction] = useState(null)

  const handleTrain = async () => {
    setStatus('training')
    const result = await predictionService.trainModel(symbol, candles, 20)
    
    if (result.success) {
      setScore(result.score)
      setStatus('trained')
      
      // Auto-load predictions
      await loadPredictions()
    } else {
      setStatus('error')
      console.error(result.error)
    }
  }

  const loadPredictions = async () => {
    const result = await predictionService.batchPredict(symbol, candles, 20)
    if (result.success && result.predictions) {
      updateMlPredictionCache(result.predictions)
      setLatestPrediction(result.predictions[result.predictions.length - 1]?.value)
    }
  }

  useEffect(() => {
    // Set up real-time predictions
    predictionService.connect(
      (pred) => setLatestPrediction(pred.prediction),
      (error) => console.error(error)
    )

    return () => {
      predictionService.disconnect()
    }
  }, [])

  return (
    <div>
      <h3>ML Predictions</h3>
      <button onClick={handleTrain} disabled={status === 'training'}>
        Train Model
      </button>
      
      {score && <p>Model Score: {score.toFixed(4)}</p>}
      {latestPrediction && <p>Latest Prediction: {latestPrediction.toFixed(2)}</p>}
      <p>Status: {status}</p>
    </div>
  )
}
```

---

## API Reference

### Python Server Endpoints

#### `POST /api/train`

Train a new ML model with historical data.

**Request Body:**
```json
{
  "symbol": "BTCUSD",
  "candles": [
    {"time": 1234567890, "open": 100, "high": 105, "low": 99, "close": 103, "volume": 1000},
    ...
  ],
  "lookback": 20
}
```

**Response:**
```json
{
  "success": true,
  "score": 0.8534,
  "features": ["sma_5", "sma_10", "price_momentum", ...],
  "samples": 280
}
```

#### `POST /api/predict`

Get a single prediction for the next price.

**Request Body:**
```json
{
  "symbol": "BTCUSD",
  "candles": [
    {"time": 1234567890, "open": 100, "high": 105, "low": 99, "close": 103, "volume": 1000},
    ...
  ]
}
```

**Response:**
```json
{
  "success": true,
  "symbol": "BTCUSD",
  "prediction": 104.52,
  "time": 1234567890,
  "current_price": 103.00
}
```

#### `POST /api/batch_predict`

Get predictions for multiple historical points.

**Request Body:**
```json
{
  "symbol": "BTCUSD",
  "candles": [...],
  "lookback": 20
}
```

**Response:**
```json
{
  "success": true,
  "symbol": "BTCUSD",
  "predictions": [
    {"time": 1234567890, "value": 104.52, "actual": 103.00},
    {"time": 1234567950, "value": 105.21, "actual": 106.00},
    ...
  ]
}
```

#### WebSocket Events

**Client → Server:**
- `subscribe_predictions` - Subscribe to real-time predictions
  ```json
  {"symbol": "BTCUSD", "candles": [...]}
  ```
- `update_candle` - Send new candle for prediction
  ```json
  {"symbol": "BTCUSD", "candles": [...]}
  ```

**Server → Client:**
- `connected` - Connection established
- `prediction` - New prediction available
  ```json
  {"symbol": "BTCUSD", "prediction": 104.52, "time": 1234567890}
  ```
- `prediction_error` - Error occurred

### TypeScript Service Methods

#### `predictionService.trainModel(symbol, candles, lookback)`

Trains a model with historical data.

**Parameters:**
- `symbol: string` - Trading symbol (e.g., "BTCUSD")
- `candles: Candle[]` - Historical OHLCV data
- `lookback: number` - Number of candles to use for features (default: 20)

**Returns:** `Promise<TrainingResult>`

#### `predictionService.predict(symbol, candles)`

Gets a single prediction.

**Parameters:**
- `symbol: string` - Trading symbol
- `candles: Candle[]` - Recent candles (at least lookback amount)

**Returns:** `Promise<PredictionResult>`

#### `predictionService.batchPredict(symbol, candles, lookback)`

Gets predictions for all historical points.

**Parameters:**
- `symbol: string` - Trading symbol
- `candles: Candle[]` - Historical data
- `lookback: number` - Lookback period

**Returns:** `Promise<BatchPredictionResult>`

#### `predictionService.connect(onPrediction, onError)`

Connects to WebSocket for real-time predictions.

**Parameters:**
- `onPrediction: (prediction) => void` - Callback for new predictions
- `onError: (error) => void` - Error callback (optional)

#### `predictionService.subscribePredictions(symbol, initialCandles)`

Subscribes to predictions for a symbol.

#### `predictionService.updateCandle(symbol, recentCandles)`

Sends new candle data to get updated prediction.

#### `predictionService.disconnect()`

Disconnects from WebSocket.

---

## ML Model Details

### Features Used

The Linear Regression model uses these technical features:

1. **Simple Moving Averages (SMA)**
   - 5-period SMA
   - 10-period SMA
   - 20-period SMA

2. **Momentum Indicators**
   - Price momentum (5-period rate of change)
   - Volume momentum (5-period rate of change)

3. **Price Range Features**
   - High-Low spread
   - Close position in range

4. **Lag Features**
   - Previous 5 close prices

### Model Training

- **Algorithm:** Linear Regression (sklearn.linear_model.LinearRegression)
- **Preprocessing:** StandardScaler for feature normalization
- **Target:** Next close price
- **Validation:** R² score reported after training

### Extending the Model

You can easily add more sophisticated models by editing `server/predictionServer.py`:

```python
from sklearn.ensemble import RandomForestRegressor
from sklearn.neural_network import MLPRegressor

class PricePredictor:
    def __init__(self, symbol: str, lookback: int = 20, model_type='linear'):
        self.symbol = symbol
        self.lookback = lookback
        
        # Choose model
        if model_type == 'random_forest':
            self.model = RandomForestRegressor(n_estimators=100)
        elif model_type == 'neural_network':
            self.model = MLPRegressor(hidden_layer_sizes=(100, 50))
        else:
            self.model = LinearRegression()
```

---

## Troubleshooting

### Python Server Won't Start

**Error:** `ModuleNotFoundError: No module named 'flask'`

**Solution:** Install Python dependencies:
```bash
pip install -r requirements.txt
```

### CORS Errors in Browser

**Error:** `Access to fetch ... has been blocked by CORS policy`

**Solution:** Ensure the Python server is running and flask-cors is installed. The server is configured to allow all origins.

### "No trained model" Error

**Error:** `No trained model for BTCUSD`

**Solution:** Train the model first before requesting predictions:
```typescript
await predictionService.trainModel('BTCUSD', candles, 20)
```

### WebSocket Connection Fails

**Error:** `WebSocket connection to 'ws://localhost:5000/socket.io/' failed`

**Solution:**
1. Ensure Python server is running on port 5000
2. Check if firewall is blocking the connection
3. Verify socket.io-client is installed: `npm install socket.io-client`

### Predictions are Inaccurate

**Solutions:**
1. **More training data:** Use more historical candles (300+ recommended)
2. **Tune lookback period:** Try different values (10-50)
3. **Better features:** Add more technical indicators to the model
4. **Different model:** Try RandomForest or neural networks instead of LinearRegression

### Port 5000 Already in Use

**Error:** `Address already in use`

**Solution:** Either kill the process using port 5000 or change the port:
```python
# In predictionServer.py
PORT = 5001  # Change to available port
```

Then update the TypeScript service:
```typescript
// In predictionService.ts
const PREDICTION_API_URL = 'http://localhost:5001/api'
const PREDICTION_WS_URL = 'http://localhost:5001'
```

---

## Next Steps

1. **Improve the Model**
   - Add more technical indicators (RSI, MACD, Bollinger Bands)
   - Try different ML algorithms (Random Forest, XGBoost, LSTM)
   - Implement feature selection

2. **Add UI Controls**
   - Create buttons to train/retrain models
   - Display model performance metrics
   - Allow users to adjust lookback period

3. **Production Deployment**
   - Deploy Python server to cloud (AWS, GCP, Heroku)
   - Add authentication/API keys
   - Implement model versioning and persistence
   - Add caching layer (Redis)

4. **Advanced Features**
   - Multiple timeframe analysis
   - Ensemble predictions (combine multiple models)
   - Confidence intervals
   - Automatic model retraining

---

## Summary

You now have a complete bridge between Python sklearn and your JavaScript TradingView chart:

1. ✅ Python server with sklearn models
2. ✅ TypeScript service for easy integration
3. ✅ Custom chart indicator
4. ✅ Real-time predictions via WebSocket
5. ✅ Batch predictions for visualization

The bridge works through HTTP REST API for training/predictions and WebSocket for real-time streaming, making it easy to integrate advanced Python ML models into your web-based trading charts!
