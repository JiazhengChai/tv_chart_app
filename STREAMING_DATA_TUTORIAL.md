# Streaming Data Tutorial for TradingView Charts

This guide will teach you how to stream your own data from various sources like Bybit API or local data into your TradingView chart application.

## Table of Contents
1. [Understanding the Data Feed System](#understanding-the-data-feed-system)
2. [Bybit API Integration](#bybit-api-integration)
3. [Local Data Source](#local-data-source)
4. [Switching Between Data Sources](#switching-between-data-sources)

---

## Understanding the Data Feed System

Your app uses a **DataFeed** interface that requires two methods:

### 1. `fetchHistory()` - Get historical candles
This fetches past price data to display on the chart initially.

```typescript
fetchHistory(request: HistoryRequest): Promise<Candle[]>
```

### 2. `subscribeRealtime()` - Stream live updates
This subscribes to real-time price updates and calls a callback when new data arrives.

```typescript
subscribeRealtime(subscription: RealtimeSubscription): () => void
```

### Data Structure

Each candle (OHLCV bar) looks like this:

```typescript
{
  time: 1729900800,  // Unix timestamp in seconds
  open: 67500.50,    // Opening price
  high: 67600.00,    // Highest price
  low: 67400.00,     // Lowest price
  close: 67550.25,   // Closing price
  volume: 150.5      // Trading volume
}
```

---

## Bybit API Integration

Bybit provides both REST API (for history) and WebSocket (for real-time data).

### Step 1: Understanding Bybit APIs

**REST API for History:**
- Endpoint: `https://api.bybit.com/v5/market/kline`
- Parameters: symbol, interval, start, end, limit

**WebSocket for Real-time:**
- URL: `wss://stream.bybit.com/v5/public/linear`
- Subscribe to: `kline.{interval}.{symbol}`

### Step 2: Create Bybit Data Feed

I'll create a complete implementation for you. This file will handle:
- Fetching historical data from Bybit REST API
- Streaming real-time candle updates via WebSocket
- Converting Bybit's data format to your app's format

### Step 3: Resolution Mapping

Bybit uses different interval names:
- `1` (1 minute) → Bybit: `1`
- `5` (5 minutes) → Bybit: `5`
- `15` (15 minutes) → Bybit: `15`
- `60` (1 hour) → Bybit: `60`
- `240` (4 hours) → Bybit: `240`
- `D` (1 day) → Bybit: `D`

---

## Local Data Source

You can stream data from:
1. **Local JSON files** - Pre-loaded data
2. **Local CSV files** - Import and parse
3. **Local database** - SQLite, MongoDB, etc.
4. **Your own backend** - Custom data processing

### Example: Streaming from Local JSON

This is useful for:
- Testing with specific datasets
- Backtesting strategies
- Replaying historical scenarios

---

## Key Concepts for Beginners

### 1. **Promises and Async/Await**

JavaScript is asynchronous. When fetching data from APIs:

```javascript
// ❌ Wrong - this won't work
const data = fetch('https://api.example.com/data')
console.log(data) // This prints a Promise, not the data!

// ✅ Correct - wait for the data
const response = await fetch('https://api.example.com/data')
const data = await response.json()
console.log(data) // Now you have the actual data
```

### 2. **WebSockets for Real-time Data**

WebSockets maintain an open connection:

```javascript
// Create connection
const ws = new WebSocket('wss://stream.example.com')

// Listen for messages
ws.onmessage = (event) => {
  const data = JSON.parse(event.data)
  console.log('New data:', data)
}

// Clean up when done
ws.close()
```

### 3. **Timestamps**

Charts need Unix timestamps (seconds since Jan 1, 1970):

```javascript
// Current time in seconds
const now = Math.floor(Date.now() / 1000)

// Convert from milliseconds
const fromDate = new Date('2024-01-01')
const timestamp = Math.floor(fromDate.getTime() / 1000)
```

---

## Common Issues & Solutions

### Issue 1: CORS Errors
**Problem:** Browser blocks API requests from different domains.

**Solution:** 
- Use a proxy server (included in this project)
- Or enable CORS on your backend
- Or use server-side fetching

### Issue 2: Time Zones
**Problem:** Candle times don't align correctly.

**Solution:** Always use UTC timestamps:
```javascript
const utcTime = Math.floor(Date.UTC(2024, 0, 1) / 1000)
```

### Issue 3: WebSocket Reconnection
**Problem:** Connection drops and chart stops updating.

**Solution:** Implement auto-reconnect (shown in Bybit example).

---

## Next Steps

1. **Start with the Bybit implementation** - See `src/services/bybitDataFeed.ts`
2. **Test with local data first** - See `src/services/localDataFeed.ts`
3. **Create your own custom feed** - Copy and modify the templates
4. **Switch data sources** - Update `src/services/config.ts`

## Testing Your Implementation

```bash
# 1. Install dependencies (if needed)
npm install

# 2. Build the project
npm run build

# 3. Run the dev server
npm run dev

# 4. Open http://localhost:5173 in your browser
```

Look for console logs to debug data flow!
