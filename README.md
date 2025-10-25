# TradingView Lightweight Chart Dashboard

React + TypeScript single-page app that embeds [TradingView Lightweight Charts](https://www.tradingview.com/lightweight-charts/) with reusable data feeds, indicator overlays, and multi-panel layouts. Stream data from **Bybit API**, **local files**, **your own backend**, or use the included mock data for testing.

## 🚀 Quick Start for Beginners

**New to JavaScript/React?** Start here:

1. **[QUICK_START.md](./QUICK_START.md)** - Step-by-step guide to stream your own data
2. **[JAVASCRIPT_BASICS.md](./JAVASCRIPT_BASICS.md)** - Learn JavaScript concepts used in this project
3. **[STREAMING_DATA_TUTORIAL.md](./STREAMING_DATA_TUTORIAL.md)** - Deep dive into data streaming

## Features

- **Multiple Data Sources**: Bybit API, local JSON/CSV files, custom backend, or mock data
- **Real-time Streaming**: WebSocket support for live price updates
- **Multi-chart Workspace**: Independent symbol and resolution controls per chart
- **Indicator Engine**: Configurable indicators (SMA example included)
- **🤖 ML Predictions**: Python sklearn integration for machine learning predictions on charts
- **Beginner-Friendly**: Heavily commented code with learning resources

## Getting Started

### JavaScript/TypeScript Setup

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

The app will open at `http://localhost:5173`

### Python Setup (for ML Predictions)

```bash
# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt

# Run the prediction server
python server/predictionServer.py
```

### Choose Your Data Source

**Option 1: Mock Data (Default - for testing)**
```bash
# No configuration needed, just run:
npm run dev
```

**Option 2: Bybit API (Real cryptocurrency data)**
```bash
# Create .env file:
echo "VITE_USE_MOCK_DATA=false" > .env
echo "VITE_DATA_FEED_TYPE=bybit" >> .env

# Run the app:
npm run dev
```

**Option 3: Local Data Files**
```bash
# 1. Add your data to public/data/YOURSYMBOL.json
# 2. Create .env file:
echo "VITE_USE_MOCK_DATA=false" > .env
echo "VITE_DATA_FEED_TYPE=local" >> .env

# Run the app:
npm run dev
```

**Option 4: Your Own Backend**
```bash
# Create .env file:
echo "VITE_USE_MOCK_DATA=false" > .env
echo "VITE_DATA_FEED_TYPE=custom" >> .env
echo "VITE_API_BASE_URL=http://localhost:4000/api" >> .env
echo "VITE_WS_BASE_URL=ws://localhost:4000/stream" >> .env

# Run the app:
npm run dev
```

See **[QUICK_START.md](./QUICK_START.md)** for detailed instructions!

## 📚 Documentation

- **[PYTHON_SKLEARN_GUIDE.md](./PYTHON_SKLEARN_GUIDE.md)** - **NEW!** ML predictions with sklearn
- **[QUICK_START.md](./QUICK_START.md)** - Complete setup guide for all data sources
- **[JAVASCRIPT_BASICS.md](./JAVASCRIPT_BASICS.md)** - JavaScript concepts explained
- **[STREAMING_DATA_TUTORIAL.md](./STREAMING_DATA_TUTORIAL.md)** - How data streaming works
- **[.env.example](./.env.example)** - Configuration templates

## Project Structure

```
src/
├── components/
│   ├── ChartPanel.tsx          # Chart component with indicators
│   └── PredictionExample.tsx   # ML prediction UI example (NEW!)
├── services/
│   ├── bybitDataFeed.ts        # Bybit API integration
│   ├── localDataFeed.ts        # Local file support
│   ├── mockDataFeed.ts         # Mock data generator
│   ├── dataFeed.ts             # Custom HTTP/WS feed
│   ├── dataFeedFactory.ts      # Switches between feeds
│   ├── predictionService.ts    # Python ML bridge (NEW!)
│   └── config.ts               # Configuration
├── indicators/
│   ├── sma.ts                  # Simple Moving Average
│   ├── mlPrediction.ts         # ML Prediction indicator (NEW!)
│   └── registry.ts             # Indicator registry
└── types/
    └── trading.ts              # TypeScript interfaces

server/
├── mockServer.js               # Optional mock backend
└── predictionServer.py         # Python sklearn ML server (NEW!)

public/data/                     # Your local data files (NEW!)
└── BTCUSD.json                 # Example data file
```

## 🎓 Learning Resources

### For Total Beginners

1. Start with **[JAVASCRIPT_BASICS.md](./JAVASCRIPT_BASICS.md)** to understand:
   - Async/await and Promises
   - WebSockets
   - JSON and data transformation
   - TypeScript basics

2. Read **[QUICK_START.md](./QUICK_START.md)** to:
   - Set up Bybit API connection
   - Load your own data files
   - Switch between data sources

3. Study the code with comments:
   - `src/services/bybitDataFeed.ts` - Every line explained!
   - `src/services/localDataFeed.ts` - Includes examples

### Helper Tools

- **Python Script**: `download_bybit_data.py` - Download real data from Bybit
  ```bash
  python download_bybit_data.py BTCUSDT 1 1000
  ```

## Data Feed Interface

All data feeds implement this interface:

```typescript
interface DataFeed {
  // Fetch historical candles
  fetchHistory(request: HistoryRequest): Promise<Candle[]>
  
  // Subscribe to real-time updates
  subscribeRealtime(subscription: RealtimeSubscription): () => void
}
```

Each candle has this structure:

```typescript
interface Candle {
  time: number      // Unix timestamp (seconds)
  open: number      // Opening price
  high: number      // Highest price
  low: number       // Lowest price
  close: number     // Closing price
  volume: number    // Trading volume
}
```

## Available Data Feeds

| Feed | File | Use Case |
|------|------|----------|
| **Bybit** | `bybitDataFeed.ts` | Real cryptocurrency data from Bybit exchange |
| **Local** | `localDataFeed.ts` | Load JSON/CSV files from disk |
| **Mock** | `mockDataFeed.ts` | Generated random data for testing |
| **Custom** | `dataFeed.ts` | Your own HTTP/WebSocket backend |

## Examples

### Using Bybit API

```typescript
// Just set the environment variable
VITE_DATA_FEED_TYPE=bybit

// The factory automatically creates BybitDataFeed
const feed = getDataFeed()

// Charts will show real Bitcoin/Ethereum prices!
```

### Loading Local Data

```typescript
// 1. Create public/data/BTCUSD.json with your candles
// 2. Set environment variable
VITE_DATA_FEED_TYPE=local

// 3. Use symbol "BTCUSD" in your chart
```

### Creating Your Own Feed

Copy any existing feed and modify it:

```typescript
// Copy bybitDataFeed.ts to myCustomFeed.ts
export class MyCustomDataFeed implements DataFeed {
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    // Fetch from your API
    const response = await fetch(`https://my-api.com/candles?symbol=${request.symbol}`)
    return await response.json()
  }
  
  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    // Connect to your WebSocket
    const ws = new WebSocket('wss://my-api.com/stream')
    // ... handle messages
  }
}
```

## 🛠️ Advanced Usage

### Adding Indicators

See `src/indicators/sma.ts` for an example. Create your own:

```typescript
import { registerIndicator } from './registry'

registerIndicator({
  id: 'myIndicator',
  name: 'My Custom Indicator',
  calculate: (candles, params) => {
    // Your calculation logic
  }
})
```

### Multiple Charts

The app supports multiple chart panels. Each can have:
- Different symbols
- Different timeframes
- Different indicators

## Troubleshooting

**CORS errors with Bybit?**
- Bybit API should work from browser. Check your internet connection.

**No data showing?**
- Open browser console (F12) to see error messages
- Check that your `.env` configuration is correct
- Verify data file exists in `public/data/` folder

**WebSocket won't connect?**
- Some networks block WebSockets - try different network
- Check browser console for connection errors

See **[QUICK_START.md](./QUICK_START.md)** for more troubleshooting help!

## Next Steps

- ✅ **Stream real data**: Follow [QUICK_START.md](./QUICK_START.md)
- ✅ **ML Predictions**: See [PYTHON_SKLEARN_GUIDE.md](./PYTHON_SKLEARN_GUIDE.md) for sklearn integration
- ✅ **Learn JavaScript**: Read [JAVASCRIPT_BASICS.md](./JAVASCRIPT_BASICS.md)
- ✅ **Add more indicators**: Extend the indicator registry
- ✅ **Create custom feeds**: Copy and modify existing feeds
- ✅ **Download real data**: Use `download_bybit_data.py` script

## Contributing

This project is designed for learning. Feel free to:
- Add more data feeds (Binance, Coinbase, etc.)
- Create new indicators
- Improve documentation
- Share your experience!

## License

MIT

