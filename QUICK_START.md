# Quick Start Guide: Streaming Your Own Data

This guide shows you **exactly** how to use different data sources in your TradingView chart app.

## 🎯 Choose Your Data Source

You have 4 options:

1. **Mock Data** - Random generated data (default, good for testing)
2. **Bybit API** - Real cryptocurrency data from Bybit exchange
3. **Local Files** - Load your own JSON/CSV data files
4. **Custom Server** - Your own backend API

---

## 🚀 Option 1: Use Bybit API (Real Crypto Data)

### Step 1: Create a `.env` file in your project root

```bash
# In /home/jzchai/tv_chart_app/
touch .env
```

### Step 2: Add this configuration to `.env`

```env
VITE_USE_MOCK_DATA=false
VITE_DATA_FEED_TYPE=bybit
```

### Step 3: Update your chart component to use a Bybit symbol

Edit `src/App.tsx` or `src/components/ChartPanel.tsx` and change the symbol to:
- `BTCUSDT` - Bitcoin/USDT
- `ETHUSDT` - Ethereum/USDT
- `SOLUSDT` - Solana/USDT

### Step 4: Run your app

```bash
npm run dev
```

### Step 5: Open browser and check console

Go to `http://localhost:5173` and open browser console (F12). You should see:

```
[DataFeed] Using BybitDataFeed
[Bybit] Fetching history: https://api.bybit.com/v5/market/kline?...
[Bybit] Received 200 candles
[Bybit] WebSocket connected
[Bybit] Subscription confirmed
```

### ✅ Success!

You're now streaming live Bitcoin prices from Bybit! 🎉

---

## 📁 Option 2: Use Local Data Files

### Step 1: Prepare your data files

You already have example files in `public/data/`:
- `BTCUSD.json` - JSON format
- `BTCUSD.csv` - CSV format

### Step 2: Create `.env` configuration

```env
VITE_USE_MOCK_DATA=false
VITE_DATA_FEED_TYPE=local
```

### Step 3: Make sure your chart uses the right symbol

The symbol name should match your filename (without extension):
- File: `BTCUSD.json` → Symbol: `BTCUSD`
- File: `ETHUSD.json` → Symbol: `ETHUSD`

### Step 4: Run your app

```bash
npm run dev
```

### How to add more data

#### Format 1: JSON Array

Create `public/data/YOURSYMBOL.json`:

```json
[
  {
    "time": 1729900800,
    "open": 100.50,
    "high": 101.00,
    "low": 100.00,
    "close": 100.75,
    "volume": 1000
  },
  {
    "time": 1729900860,
    "open": 100.75,
    "high": 102.00,
    "low": 100.50,
    "close": 101.50,
    "volume": 1200
  }
]
```

#### Format 2: CSV

Create `public/data/YOURSYMBOL.csv`:

```csv
time,open,high,low,close,volume
1729900800,100.50,101.00,100.00,100.75,1000
1729900860,100.75,102.00,100.50,101.50,1200
```

**Important Notes:**
- `time` must be Unix timestamp in **seconds**
- Files must be in `public/data/` folder
- Use `.json` or `.csv` extension

---

## 🖥️ Option 3: Custom Server (Your Own Backend)

### Step 1: Create `.env` configuration

```env
VITE_USE_MOCK_DATA=false
VITE_DATA_FEED_TYPE=custom
VITE_API_BASE_URL=http://localhost:4000/api
VITE_WS_BASE_URL=ws://localhost:4000/stream
```

### Step 2: Your server needs these endpoints

#### REST API: GET /api/history

Query parameters:
- `symbol`: e.g., "BTCUSD"
- `resolution`: e.g., "1", "5", "60", "D"
- `from`: Unix timestamp (seconds)
- `to`: Unix timestamp (seconds)

Response format:
```json
{
  "candles": [
    {
      "time": 1729900800,
      "open": 100.50,
      "high": 101.00,
      "low": 100.00,
      "close": 100.75,
      "volume": 1000
    }
  ]
}
```

#### WebSocket: ws://localhost:4000/stream

Query parameters:
- `symbol`: e.g., "BTCUSD"
- `resolution`: e.g., "1"

Message format (JSON):
```json
{
  "time": 1729900800,
  "open": 100.50,
  "high": 101.00,
  "low": 100.00,
  "close": 100.75,
  "volume": 1000
}
```

### Step 3: Run your app

```bash
npm run dev
```

---

## 🔄 Switching Between Data Sources

### Method 1: Use `.env` file (Recommended)

Create `.env` in project root:

```env
# For Bybit
VITE_USE_MOCK_DATA=false
VITE_DATA_FEED_TYPE=bybit

# For Local Files
# VITE_USE_MOCK_DATA=false
# VITE_DATA_FEED_TYPE=local

# For Mock Data
# VITE_USE_MOCK_DATA=true

# For Custom Server
# VITE_USE_MOCK_DATA=false
# VITE_DATA_FEED_TYPE=custom
# VITE_API_BASE_URL=http://localhost:4000/api
# VITE_WS_BASE_URL=ws://localhost:4000/stream
```

### Method 2: Temporarily change config

Edit `src/services/config.ts`:

```typescript
export const USE_MOCK_DATA = false  // Set to true for mock data
export const DATA_FEED_TYPE = 'bybit' // 'mock' | 'bybit' | 'local' | 'custom'
```

**⚠️ Important:** After changing `.env`, restart your dev server!

---

## 🐛 Troubleshooting

### Problem: "CORS error" when using Bybit

**Solution:** Bybit API should work directly from the browser. If you see CORS errors, it might be a network issue. Try:
1. Check your internet connection
2. Try a different network
3. Use a proxy server (advanced)

### Problem: "File not found" with local data

**Solution:** 
1. Make sure the file is in `public/data/` folder
2. Check filename matches symbol exactly (case-sensitive)
3. Verify the file has `.json` or `.csv` extension

### Problem: Chart shows "No data"

**Solution:**
1. Open browser console (F12)
2. Look for error messages
3. Check if data is being fetched:
   - You should see `[Bybit] Fetching history...` or similar
   - Check if candles are being received

### Problem: WebSocket won't connect

**Solution:**
1. Check browser console for errors
2. Verify WebSocket URL is correct
3. Some networks block WebSocket - try different network

---

## 📊 Understanding the Data Flow

### When chart loads:

1. **Chart Panel** creates the chart
2. **Data Feed Factory** chooses which feed to use
3. **fetchHistory()** is called to get historical data
4. **Chart displays** the historical candles
5. **subscribeRealtime()** starts streaming live updates
6. **Chart updates** as new candles arrive

### Visual Flow:

```
User opens app
    ↓
ChartPanel.tsx creates chart
    ↓
Calls getDataFeed() from factory
    ↓
Factory checks config (Bybit? Local? Mock?)
    ↓
Returns appropriate DataFeed
    ↓
fetchHistory() loads initial data
    ↓
Chart renders with historical candles
    ↓
subscribeRealtime() starts streaming
    ↓
Chart updates with live data
```

---

## 💡 Tips for Beginners

### Start Simple
1. Begin with mock data (default)
2. Then try local files
3. Finally, connect to Bybit API

### Check Console Logs
Always have browser console open (F12) to see what's happening:
- Data loading messages
- Error messages
- WebSocket connection status

### Test with Small Data
When using local files, start with just 5-10 candles to make sure everything works.

### Use the Right Symbol
- Bybit: Use `BTCUSDT`, `ETHUSDT`, etc.
- Local: Match your filename (without extension)

### Timestamps are Tricky
- Always use Unix timestamps in **seconds** (not milliseconds)
- Use UTC timezone
- Online converter: https://www.epochconverter.com/

---

## 🎓 Next Steps

1. **Read the full tutorial:** See `STREAMING_DATA_TUTORIAL.md`
2. **Examine the code:** Look at `src/services/bybitDataFeed.ts` with comments
3. **Create your own feed:** Copy and modify existing feeds
4. **Experiment:** Try different symbols, timeframes, and data sources

---

## 📚 Resources

- **Bybit API Docs:** https://bybit-exchange.github.io/docs/v5/intro
- **TradingView Lightweight Charts:** https://tradingview.github.io/lightweight-charts/
- **JavaScript Fetch API:** https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- **WebSocket Guide:** https://developer.mozilla.org/en-US/docs/Web/API/WebSocket

---

## ❓ Need Help?

Common questions:

**Q: Can I use other exchanges like Binance?**  
A: Yes! Copy `bybitDataFeed.ts` and modify it for Binance API.

**Q: How do I get historical data for local files?**  
A: Use the Python script example in `localDataFeed.ts` or download from exchange websites.

**Q: Can I mix data sources?**  
A: Not directly, but you can create a custom feed that combines multiple sources.

**Q: Is this suitable for production?**  
A: The Bybit feed is ready to use. For production, add error handling, rate limiting, and authentication.
