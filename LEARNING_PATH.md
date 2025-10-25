# 🎓 Complete Learning Path: Streaming Your Own Data

Welcome! This guide will take you from **total beginner** to **streaming real data** into your TradingView chart app.

## 📋 What You'll Learn

By the end of this tutorial, you'll be able to:

✅ Stream **real cryptocurrency prices** from Bybit exchange  
✅ Load your **own data files** (JSON/CSV) into the chart  
✅ Understand how **WebSockets** work for real-time updates  
✅ Create **custom data feeds** for any data source  
✅ Understand the **JavaScript/TypeScript** code  

## 🗺️ Your Learning Path

Follow these steps in order:

### Step 1: Understand JavaScript Basics (30 minutes)

**Read:** [JAVASCRIPT_BASICS.md](./JAVASCRIPT_BASICS.md)

This explains:
- Async/await (how to fetch data)
- WebSockets (how to stream data)
- Callbacks (how to handle events)
- JSON (how data is formatted)
- Array methods (how to transform data)

**Why:** You need these concepts to understand the code.

**Action:** Try the practice exercises in the guide!

---

### Step 2: Quick Start with Mock Data (10 minutes)

**Goal:** Get the app running with fake data.

```bash
# 1. Install dependencies
npm install

# 2. Run the app
npm run dev

# 3. Open http://localhost:5173 in your browser
```

You should see a chart with random moving data!

**What's happening:**
- `MockDataFeed` generates random prices
- Chart updates every 1-2 seconds
- No external APIs needed

**Next:** Let's use real data!

---

### Step 3: Stream Real Data from Bybit (15 minutes)

**Read:** [QUICK_START.md](./QUICK_START.md) - "Option 1: Use Bybit API"

**Goal:** Show real Bitcoin prices on your chart.

```bash
# 1. Create .env file
echo "VITE_USE_MOCK_DATA=false" > .env
echo "VITE_DATA_FEED_TYPE=bybit" >> .env

# 2. Restart the dev server (Ctrl+C, then npm run dev again)
npm run dev

# 3. Open browser console (F12) and look for:
# "[Bybit] Fetching history..."
# "[Bybit] WebSocket connected"
```

**What's happening:**
- `BybitDataFeed` connects to Bybit's API
- Fetches historical Bitcoin prices via HTTP
- Streams live updates via WebSocket
- Updates chart in real-time!

**Explore:**
- Open `src/services/bybitDataFeed.ts`
- Read the comments - every line is explained
- Watch the browser console to see data flow

---

### Step 4: Load Your Own Data Files (20 minutes)

**Read:** [QUICK_START.md](./QUICK_START.md) - "Option 2: Use Local Data Files"

**Goal:** Display your own historical data.

```bash
# 1. Look at the example file
cat public/data/BTCUSD.json

# 2. Create your own data file
# public/data/MYDATA.json with this format:
[
  {
    "time": 1729900800,
    "open": 100.0,
    "high": 105.0,
    "low": 98.0,
    "close": 102.0,
    "volume": 1000
  }
]

# 3. Configure to use local data
echo "VITE_USE_MOCK_DATA=false" > .env
echo "VITE_DATA_FEED_TYPE=local" >> .env

# 4. Restart and use symbol "MYDATA"
npm run dev
```

**What's happening:**
- `LocalDataFeed` loads JSON/CSV from `public/data/`
- Filters data by time range
- Simulates real-time updates by replaying data

**Use case:** Perfect for backtesting, replaying scenarios, or visualizing historical datasets.

---

### Step 5: Understand the Architecture (15 minutes)

**Read:** [STREAMING_DATA_TUTORIAL.md](./STREAMING_DATA_TUTORIAL.md) - "Understanding the Data Feed System"

**Goal:** Understand how everything fits together.

```
User opens app
    ↓
ChartPanel creates chart
    ↓
Calls getDataFeed() 
    ↓
Factory returns: BybitDataFeed | LocalDataFeed | MockDataFeed | CustomDataFeed
    ↓
fetchHistory() loads initial candles
    ↓
Chart renders historical data
    ↓
subscribeRealtime() starts WebSocket
    ↓
Chart updates with live data
```

**Key concepts:**
- **DataFeed interface** - Contract all feeds must implement
- **Factory pattern** - Switches between feeds based on config
- **Candle structure** - OHLCV (Open, High, Low, Close, Volume) format
- **Two-phase loading** - History first, then real-time

---

### Step 6: Download Real Historical Data (15 minutes)

**Goal:** Get real market data from Bybit and save it locally.

```bash
# 1. Install Python requests library
pip install requests

# 2. Download Bitcoin data (1000 1-minute candles)
python download_bybit_data.py BTCUSDT 1 1000

# This creates: public/data/BTCUSD.json

# 3. Use it in your app
echo "VITE_DATA_FEED_TYPE=local" > .env
npm run dev
```

**What you can do:**
- Download any symbol: ETHUSDT, SOLUSDT, etc.
- Any timeframe: 1, 5, 15, 60, 240, D
- Save to JSON for offline analysis

---

### Step 7: Create Your Own Data Feed (30 minutes)

**Goal:** Create a custom feed for your specific needs.

**Options:**

#### A) Connect to Another Exchange (e.g., Binance)

```bash
# 1. Copy Bybit feed as template
cp src/services/bybitDataFeed.ts src/services/binanceDataFeed.ts

# 2. Modify URLs:
# REST: https://api.binance.com/api/v3/klines
# WS: wss://stream.binance.com:9443/ws

# 3. Adjust data format conversion

# 4. Register in factory
# Edit: src/services/dataFeedFactory.ts
```

#### B) Connect to Your Database

```typescript
export class DatabaseDataFeed implements DataFeed {
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    // Query your database
    const response = await fetch(`/api/db/candles?symbol=${request.symbol}`)
    return await response.json()
  }
  
  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    // Poll database or use database triggers
    const intervalId = setInterval(async () => {
      const latest = await fetchLatestCandle()
      subscription.onRealtime(latest)
    }, 5000)
    
    return () => clearInterval(intervalId)
  }
}
```

#### C) Stream from IoT Sensors

```typescript
export class SensorDataFeed implements DataFeed {
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    // Load historical sensor readings
    return await loadSensorHistory(request.from, request.to)
  }
  
  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    // Connect to sensor stream
    const mqtt = connectToMQTT('sensors/temperature')
    mqtt.on('message', (data) => {
      const candle = convertSensorData(data)
      subscription.onRealtime(candle)
    })
    return () => mqtt.disconnect()
  }
}
```

---

## 🎯 Practice Projects

Now that you understand the basics, try these:

### Beginner Projects

1. **Multi-Symbol Dashboard**
   - Display BTC, ETH, SOL side-by-side
   - Use Bybit feed for all three

2. **Historical Analysis**
   - Download 1 month of Bitcoin data
   - Load it with LocalDataFeed
   - Add indicators to analyze trends

3. **Data Converter**
   - Download data from one exchange
   - Convert format and save as JSON
   - Load into chart

### Intermediate Projects

4. **Custom Aggregation**
   - Download 1-minute data
   - Create 5-minute candles by aggregating
   - Display both timeframes

5. **Multi-Source Feed**
   - Combine data from Bybit + Binance
   - Average prices from both
   - Show composite chart

6. **Alert System**
   - Add price alerts
   - Trigger when price crosses threshold
   - Use WebSocket for real-time detection

### Advanced Projects

7. **Your Own Trading Bot**
   - Use data feeds for signals
   - Implement simple strategy (e.g., MA crossover)
   - Backtest with historical data

8. **Real-time Analytics**
   - Calculate custom indicators
   - Display multiple charts with correlations
   - Stream from multiple symbols

9. **Production App**
   - Add user authentication
   - Store preferences in database
   - Deploy to cloud

---

## 📊 Cheat Sheet: Common Tasks

### Change Symbol
```typescript
// In ChartPanel.tsx:
const symbol = 'ETHUSDT' // Change this
```

### Change Timeframe
```typescript
// In ChartPanel.tsx:
const resolution = '5' // 1, 5, 15, 60, 240, D
```

### Switch Data Source
```bash
# Edit .env file:
VITE_DATA_FEED_TYPE=bybit   # or local, mock, custom
```

### Add Console Logging
```typescript
// In any feed file:
console.log('[MyFeed] Data:', data)
```

### Test WebSocket Connection
```typescript
// In browser console:
const ws = new WebSocket('wss://stream.bybit.com/v5/public/linear')
ws.onopen = () => console.log('Connected!')
ws.onmessage = (e) => console.log('Message:', e.data)
```

### Convert Timestamp
```javascript
// Milliseconds to seconds
const seconds = Math.floor(Date.now() / 1000)

// Seconds to Date
const date = new Date(timestamp * 1000)

// Date to seconds
const seconds = Math.floor(date.getTime() / 1000)
```

---

## 🐛 Common Mistakes & Solutions

### Mistake 1: Forgot to restart after changing .env

**Problem:** Changed `.env` but nothing happened.

**Solution:** Kill dev server (Ctrl+C) and run `npm run dev` again.

---

### Mistake 2: Wrong timestamp format

**Problem:** Chart shows dates in 1970 or 2060.

**Solution:** 
- Use **seconds**, not milliseconds
- `Math.floor(Date.now() / 1000)` ✅
- `Date.now()` ❌ (this is milliseconds)

---

### Mistake 3: Symbol mismatch

**Problem:** "File not found" error with local data.

**Solution:**
- Filename: `BTCUSD.json`
- Symbol in code: `'BTCUSD'` (exact match!)
- Case-sensitive on Linux!

---

### Mistake 4: Not handling errors

**Problem:** App crashes on network failure.

**Solution:**
```typescript
try {
  const response = await fetch(url)
  return await response.json()
} catch (error) {
  console.error('Failed:', error)
  return [] // Return empty array instead of crashing
}
```

---

### Mistake 5: WebSocket keeps reconnecting

**Problem:** Too many reconnection attempts.

**Solution:**
```typescript
let reconnectCount = 0
const MAX_RECONNECTS = 5

const reconnect = () => {
  if (reconnectCount < MAX_RECONNECTS) {
    reconnectCount++
    setTimeout(connect, 3000)
  }
}
```

---

## 📚 Quick Reference

### File Locations

| Purpose | File Path |
|---------|-----------|
| Bybit integration | `src/services/bybitDataFeed.ts` |
| Local files | `src/services/localDataFeed.ts` |
| Mock data | `src/services/mockDataFeed.ts` |
| Configuration | `src/services/config.ts` |
| Factory | `src/services/dataFeedFactory.ts` |
| Data files | `public/data/*.json` |
| Environment | `.env` |

### API Endpoints

| Service | REST API | WebSocket |
|---------|----------|-----------|
| Bybit | `https://api.bybit.com/v5/market/kline` | `wss://stream.bybit.com/v5/public/linear` |
| Binance | `https://api.binance.com/api/v3/klines` | `wss://stream.binance.com:9443/ws` |
| Coinbase | `https://api.exchange.coinbase.com/products/{symbol}/candles` | `wss://ws-feed.exchange.coinbase.com` |

---

## 🎓 You've Made It!

You now know:

✅ How to stream data from Bybit API  
✅ How to load local JSON/CSV files  
✅ How WebSockets work  
✅ How to create custom data feeds  
✅ JavaScript concepts for async data  
✅ TypeScript interfaces and types  

**Next steps:**
- Build something cool!
- Share what you learned
- Help others get started

---

## 🤝 Get Help

If you're stuck:

1. **Check browser console** - F12 to see errors
2. **Read error messages** - They usually tell you what's wrong
3. **Add console.log()** - Debug by printing values
4. **Start simple** - Use mock data first, then real data
5. **Ask questions** - Search or ask in communities

---

## 🌟 Success Stories

Try to build these and share your results:

- [ ] Display live Bitcoin price
- [ ] Load your own CSV data
- [ ] Create 3-chart dashboard
- [ ] Download historical data
- [ ] Build custom indicator
- [ ] Stream from your database
- [ ] Add price alerts
- [ ] Deploy to production

Good luck! 🚀
