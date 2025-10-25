# 🎯 Python sklearn Predictions - Command Reference

## Installation

### Quick Setup (Recommended)
```bash
./setup_predictions.sh
```

### Manual Setup
```bash
# Install Python dependencies
pip install -r requirements.txt

# Install npm dependencies (already done)
npm install socket.io-client
```

## Running Servers

### Start All Servers (You need 2-3 terminals)

**Terminal 1: Python Prediction Server** (Required)
```bash
npm run predict-server
# or
python server/predictionServer.py
```
✅ Should see: `Starting ML Prediction Server on port 5000`

**Terminal 2: Vite Dev Server** (Required)
```bash
npm run dev
```
✅ Should see: `Local: http://localhost:5173`

**Terminal 3: Mock Data Server** (Optional - for testing)
```bash
npm run mock-server
```
✅ Should see: `Mock trading server listening on http://localhost:4000`

## Testing

### Test Python Server
```bash
# Run complete test suite
python test_prediction_server.py
```

Expected output:
```
Health Check         ✓ PASS
Training             ✓ PASS
Single Prediction    ✓ PASS
Batch Prediction     ✓ PASS

🎉 All tests passed!
```

### Test with curl
```bash
# Health check
curl http://localhost:5000/api/health

# Train model (with sample data)
curl -X POST http://localhost:5000/api/train \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "TEST",
    "candles": [
      {"time": 1000, "open": 100, "high": 105, "low": 99, "close": 103, "volume": 1000},
      {"time": 1060, "open": 103, "high": 107, "low": 102, "close": 106, "volume": 1200}
    ],
    "lookback": 2
  }'
```

## Development Commands

### Frontend
```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Python
```bash
# Start prediction server
npm run predict-server

# Or with Python directly
python server/predictionServer.py

# Run tests
python test_prediction_server.py

# Install new Python packages
pip install package-name
pip freeze > requirements.txt
```

## Usage Examples

### TypeScript/JavaScript

```typescript
// Import the service
import { predictionService } from './services/predictionService'
import { updateMlPredictionCache } from './indicators/mlPrediction'

// 1. Train a model
const trainResult = await predictionService.trainModel(
  'BTCUSD',      // symbol
  candles,       // your candle data
  20             // lookback period
)

// 2. Get batch predictions
const batchResult = await predictionService.batchPredict(
  'BTCUSD',
  candles,
  20
)

// 3. Display on chart
if (batchResult.success && batchResult.predictions) {
  updateMlPredictionCache(batchResult.predictions)
}

// 4. Real-time predictions
predictionService.connect(
  (pred) => console.log('Prediction:', pred.prediction),
  (err) => console.error('Error:', err)
)

predictionService.subscribePredictions('BTCUSD', recentCandles)
```

### Python API Calls

```bash
# Train model
curl -X POST http://localhost:5000/api/train \
  -H "Content-Type: application/json" \
  -d '{"symbol": "BTCUSD", "candles": [...], "lookback": 20}'

# Get prediction
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"symbol": "BTCUSD", "candles": [...]}'

# Get batch predictions
curl -X POST http://localhost:5000/api/batch_predict \
  -H "Content-Type: application/json" \
  -d '{"symbol": "BTCUSD", "candles": [...], "lookback": 20}'
```

## React Component Usage

```tsx
import { PredictionExample } from './components/PredictionExample'

function App() {
  const [candles, setCandles] = useState<Candle[]>([])
  
  return (
    <PredictionExample
      symbol="BTCUSD"
      candles={candles}
      onPredictionUpdate={(pred) => console.log(pred)}
    />
  )
}
```

## Configuration

### Change Python Server Port

Edit `server/predictionServer.py`:
```python
PORT = 5001  # Change to your preferred port
```

Then update TypeScript service `src/services/predictionService.ts`:
```typescript
const PREDICTION_API_URL = 'http://localhost:5001/api'
const PREDICTION_WS_URL = 'http://localhost:5001'
```

### Customize ML Model

Edit `server/predictionServer.py`:
```python
from sklearn.ensemble import RandomForestRegressor

class PricePredictor:
    def __init__(self, ...):
        # Use RandomForest instead of LinearRegression
        self.model = RandomForestRegressor(n_estimators=100)
```

### Add More Features

Edit `create_features()` in `server/predictionServer.py`:
```python
def create_features(self, candles: pd.DataFrame) -> pd.DataFrame:
    df = candles.copy()
    
    # Add your custom features
    df['rsi'] = self.calculate_rsi(df['close'])
    df['macd'] = self.calculate_macd(df['close'])
    
    return df
```

## Debugging

### Check Python Server Status
```bash
# Check if server is running
curl http://localhost:5000/api/health

# View server logs
# The server prints logs to the terminal where you started it
```

### Check Browser Console
```javascript
// In browser console (F12)
// Check if service is connected
predictionService.isWebSocketConnected()

// Manually test
await predictionService.healthCheck()
```

### Common Issues

**Port 5000 already in use:**
```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>
```

**Python module not found:**
```bash
pip install -r requirements.txt
```

**CORS errors:**
```bash
# Make sure flask-cors is installed
pip install flask-cors
```

**WebSocket connection failed:**
```bash
# Install socket.io-client
npm install socket.io-client

# Check if server is running
curl http://localhost:5000/api/health
```

## File Locations

### Key Files
```
server/predictionServer.py        # Python ML server
src/services/predictionService.ts # TypeScript bridge
src/indicators/mlPrediction.ts    # Chart indicator
src/components/PredictionExample.tsx  # Example UI

requirements.txt                  # Python dependencies
package.json                      # npm scripts
```

### Documentation
```
PYTHON_SKLEARN_GUIDE.md          # Complete guide
PYTHON_PREDICTIONS_QUICKSTART.md # Quick start
IMPLEMENTATION_SUMMARY.md        # What was created
DATA_FLOW_DIAGRAM.md            # How it works
COMMANDS.md                      # This file
```

### Test Files
```
test_prediction_server.py        # Python server tests
setup_predictions.sh             # Setup script
```

### Example Files
```
src/App.integration-example.tsx  # Full integration example
```

## Useful Snippets

### Get Current Predictions
```typescript
import { getMlPredictionCache } from './indicators/mlPrediction'

const predictions = getMlPredictionCache()
console.log('Current predictions:', predictions)
```

### Clear Predictions
```typescript
import { clearMlPredictionCache } from './indicators/mlPrediction'

clearMlPredictionCache()
```

### Check Server Health
```typescript
const isHealthy = await predictionService.healthCheck()
if (isHealthy) {
  console.log('Server is running!')
}
```

### Disconnect WebSocket
```typescript
predictionService.disconnect()
```

## Production Deployment

### Build for Production
```bash
# Build frontend
npm run build

# Frontend files will be in dist/
# Deploy to Vercel, Netlify, etc.
```

### Deploy Python Server
```bash
# Install production dependencies
pip install gunicorn

# Run with gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 --worker-class eventlet server.predictionServer:app

# Or deploy to:
# - Heroku
# - AWS Lambda (with Zappa)
# - Google Cloud Run
# - DigitalOcean
```

## Environment Variables

Create `.env` file:
```bash
# Python server URL
VITE_PREDICTION_API_URL=http://localhost:5000/api
VITE_PREDICTION_WS_URL=http://localhost:5000

# For production
VITE_PREDICTION_API_URL=https://your-api.com/api
VITE_PREDICTION_WS_URL=wss://your-api.com
```

## Quick Reference

| Command | Description |
|---------|-------------|
| `./setup_predictions.sh` | One-command setup |
| `npm run predict-server` | Start Python server |
| `npm run dev` | Start dev server |
| `python test_prediction_server.py` | Run tests |
| `pip install -r requirements.txt` | Install Python deps |
| `npm install socket.io-client` | Install WebSocket client |

## Getting Help

1. **Read the guides:**
   - `PYTHON_SKLEARN_GUIDE.md` - Detailed documentation
   - `PYTHON_PREDICTIONS_QUICKSTART.md` - Quick start
   - `DATA_FLOW_DIAGRAM.md` - Visual diagrams

2. **Check examples:**
   - `src/components/PredictionExample.tsx` - Full example
   - `src/App.integration-example.tsx` - Integration example

3. **Run tests:**
   ```bash
   python test_prediction_server.py
   ```

4. **Check logs:**
   - Browser console (F12)
   - Python server terminal output

---

**That's it!** You now have all the commands you need to work with Python sklearn predictions in your TradingView chart app. 🚀
