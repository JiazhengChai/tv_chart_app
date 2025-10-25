# 🚀 Quick Start: Python sklearn Predictions

Get ML predictions on your TradingView charts in 3 steps!

## Step 1: Install Python Dependencies

```bash
# Run the setup script
./setup_predictions.sh

# Or manually:
pip install -r requirements.txt
```

## Step 2: Start the Servers

Open **3 terminals**:

### Terminal 1: Python Prediction Server
```bash
npm run predict-server
```
✅ Should see: "Starting ML Prediction Server on port 5000"

### Terminal 2: Vite Dev Server
```bash
npm run dev
```
✅ Should see: "Local: http://localhost:5173"

### Terminal 3 (Optional): Mock Data
```bash
npm run mock-server
```

## Step 3: Use in Your Code

### Simple Example - 3 Lines

```typescript
import { predictionService } from './services/predictionService'
import { updateMlPredictionCache } from './indicators/mlPrediction'

// 1. Train
await predictionService.trainModel('BTCUSD', candles, 20)

// 2. Get predictions
const result = await predictionService.batchPredict('BTCUSD', candles, 20)

// 3. Display on chart
updateMlPredictionCache(result.predictions!)
```

### Full Example Component

Copy `src/components/PredictionExample.tsx` into your App and use:

```typescript
import { PredictionExample } from './components/PredictionExample'

<PredictionExample 
  symbol="BTCUSD"
  candles={yourCandleData}
/>
```

This gives you a complete UI with Train/Predict buttons!

## Test It Works

```bash
# Run the test suite
python test_prediction_server.py
```

Should show all tests passing ✓

## What You Get

1. **REST API** for training and predictions
2. **WebSocket** for real-time streaming predictions
3. **Chart Indicator** that displays predictions as green dashed line
4. **TypeScript Service** - no need to write Python bridge code!

## Architecture

```
Browser (TypeScript)     ←→     Python Server (Flask)
  - PredictionService    ←→     - sklearn models
  - ML Indicator         ←→     - REST API
  - React UI             ←→     - WebSocket
```

## Next Steps

📖 Read the full guide: **[PYTHON_SKLEARN_GUIDE.md](./PYTHON_SKLEARN_GUIDE.md)**

- Detailed API reference
- How the ML model works  
- Real-time streaming setup
- Customization examples
- Troubleshooting

## Common Issues

**Port 5000 in use?**
```python
# Edit server/predictionServer.py
PORT = 5001  # Change port
```

**"No trained model" error?**
```typescript
// Train first!
await predictionService.trainModel('BTCUSD', candles, 20)
```

**WebSocket won't connect?**
```bash
# Make sure socket.io-client is installed
npm install socket.io-client
```

---

Happy predicting! 🎯
