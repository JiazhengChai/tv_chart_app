# JavaScript Basics for Data Streaming

This guide explains the JavaScript concepts you need to understand data streaming in this project.

## 🎯 Core Concepts

### 1. Promises and Async/Await

JavaScript runs asynchronously - it doesn't wait for operations to complete.

#### ❌ Wrong Way:
```javascript
const data = fetch('https://api.example.com/data')
console.log(data) // Prints: Promise { <pending> }
// ❌ This doesn't work! You get a Promise, not the data
```

#### ✅ Right Way:
```javascript
// Option 1: Using .then()
fetch('https://api.example.com/data')
  .then(response => response.json())
  .then(data => {
    console.log(data) // ✅ Now you have the actual data
  })

// Option 2: Using async/await (cleaner, more readable)
const response = await fetch('https://api.example.com/data')
const data = await response.json()
console.log(data) // ✅ Now you have the actual data
```

**Key Points:**
- `await` pauses execution until the Promise resolves
- Can only use `await` inside `async` functions
- Always handle errors with try/catch

#### Example from your code:
```javascript
async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
  const response = await fetch(buildHistoryUrl(request))
  //    ↑ Wait for the HTTP request to complete
  
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }
  
  const data = await response.json()
  //    ↑ Wait for JSON parsing to complete
  
  return data.candles
}
```

---

### 2. WebSockets (Real-time Communication)

WebSockets maintain a persistent connection for two-way communication.

#### HTTP vs WebSocket:

**HTTP (Traditional):**
```
Client: "Give me data" → Server: "Here's data"
Client: "Give me data" → Server: "Here's data"
Client: "Give me data" → Server: "Here's data"
(Each request creates a new connection)
```

**WebSocket:**
```
Client: "Connect" → Server: "Connected"
    ↓ (Connection stays open)
Server: "Here's new data"
Server: "Here's new data"
Server: "Here's new data"
(Server pushes data whenever available)
```

#### Basic WebSocket Usage:

```javascript
// 1. Create connection
const ws = new WebSocket('wss://stream.example.com')

// 2. Listen for connection open
ws.onopen = () => {
  console.log('Connected!')
  ws.send('Hello server!') // Send a message
}

// 3. Listen for incoming messages
ws.onmessage = (event) => {
  const data = JSON.parse(event.data)
  console.log('Received:', data)
}

// 4. Listen for errors
ws.onerror = (error) => {
  console.error('WebSocket error:', error)
}

// 5. Listen for connection close
ws.onclose = () => {
  console.log('Disconnected')
}

// 6. Close connection when done
ws.close()
```

#### Example from your code (Bybit):

```javascript
subscribeRealtime(subscription: RealtimeSubscription): () => void {
  const ws = new WebSocket('wss://stream.bybit.com/v5/public/linear')
  
  ws.onopen = () => {
    // Subscribe to price updates
    ws.send(JSON.stringify({
      op: 'subscribe',
      args: ['kline.1.BTCUSDT']
    }))
  }
  
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data)
    
    if (message.data) {
      // New price update received!
      const candle = convertToCandle(message.data[0])
      onRealtime(candle) // Update the chart
    }
  }
  
  // Return cleanup function
  return () => {
    ws.close()
  }
}
```

---

### 3. Callbacks (Functions as Arguments)

Functions can be passed as arguments to other functions.

#### Simple Example:

```javascript
// This function takes another function as an argument
function doSomethingAsync(callback) {
  setTimeout(() => {
    callback('Done!')
  }, 1000)
}

// Pass a function as the callback
doSomethingAsync((result) => {
  console.log(result) // Prints: "Done!" after 1 second
})
```

#### Example from your code:

```javascript
subscribeRealtime({
  symbol: 'BTCUSD',
  resolution: '1',
  onRealtime: (candle) => {
    // This function is called whenever new data arrives
    console.log('New candle:', candle)
  },
  onError: (error) => {
    // This function is called when an error occurs
    console.error('Error:', error)
  }
})
```

---

### 4. TypeScript Interfaces

Interfaces define the "shape" of objects - what properties they should have.

#### Example:

```typescript
// Define the structure
interface Candle {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

// TypeScript checks this matches the interface
const myCandle: Candle = {
  time: 1729900800,
  open: 67500.50,
  high: 67600.00,
  low: 67400.00,
  close: 67550.25,
  volume: 150.5
}

// ❌ This would cause an error (missing properties)
const badCandle: Candle = {
  time: 1729900800,
  price: 67500
}
```

**Benefits:**
- Catch errors at compile time
- Better IDE autocomplete
- Self-documenting code

---

### 5. JSON (JavaScript Object Notation)

JSON is the standard format for exchanging data between client and server.

#### Converting between JSON and JavaScript:

```javascript
// JavaScript object
const candle = {
  time: 1729900800,
  open: 67500.50,
  close: 67550.25
}

// Convert to JSON string (for sending over network)
const jsonString = JSON.stringify(candle)
// Result: '{"time":1729900800,"open":67500.5,"close":67550.25}'

// Convert JSON string back to object
const parsed = JSON.parse(jsonString)
// Result: { time: 1729900800, open: 67500.5, close: 67550.25 }
```

#### Example from your code:

```javascript
// Receive JSON from server
ws.onmessage = (event) => {
  // event.data is a JSON string like: '{"time": 123, "price": 456}'
  const data = JSON.parse(event.data) // Convert to object
  console.log(data.time) // Access properties
}

// Send JSON to server
ws.send(JSON.stringify({
  op: 'subscribe',
  symbol: 'BTCUSD'
}))
```

---

### 6. Array Methods

JavaScript arrays have powerful built-in methods.

#### map() - Transform each element

```javascript
const numbers = [1, 2, 3, 4]

// Old way (loop)
const doubled = []
for (let i = 0; i < numbers.length; i++) {
  doubled.push(numbers[i] * 2)
}

// Modern way (map)
const doubled = numbers.map(n => n * 2)
// Result: [2, 4, 6, 8]
```

**Example from your code:**
```javascript
// Convert array of Bybit candles to our format
const candles = data.result.list.map(bybitCandle => ({
  time: Number(bybitCandle[0]) / 1000,
  open: Number(bybitCandle[1]),
  high: Number(bybitCandle[2]),
  low: Number(bybitCandle[3]),
  close: Number(bybitCandle[4]),
  volume: Number(bybitCandle[5])
}))
```

#### filter() - Keep only elements that match a condition

```javascript
const numbers = [1, 2, 3, 4, 5, 6]

const evenNumbers = numbers.filter(n => n % 2 === 0)
// Result: [2, 4, 6]
```

**Example from your code:**
```javascript
// Keep only candles in time range
const filtered = candles.filter(c => c.time >= from && c.time <= to)
```

#### reduce() - Combine all elements into a single value

```javascript
const numbers = [1, 2, 3, 4]

const sum = numbers.reduce((total, n) => total + n, 0)
// Result: 10
```

**Example from your code:**
```javascript
// Calculate total volume
const totalVolume = candles.reduce((sum, c) => sum + c.volume, 0)
```

---

### 7. Arrow Functions

Arrow functions are a shorter syntax for writing functions.

#### Traditional function:
```javascript
function add(a, b) {
  return a + b
}
```

#### Arrow function:
```javascript
const add = (a, b) => a + b

// With single parameter, parentheses optional
const double = n => n * 2

// With multiple lines, use curly braces
const addAndLog = (a, b) => {
  const result = a + b
  console.log(result)
  return result
}
```

**Example from your code:**
```javascript
// Traditional
ws.onmessage = function(event) {
  console.log(event.data)
}

// Arrow function (cleaner)
ws.onmessage = (event) => {
  console.log(event.data)
}
```

---

### 8. Timers and Intervals

JavaScript can schedule code to run in the future.

#### setTimeout() - Run once after delay

```javascript
setTimeout(() => {
  console.log('This runs after 2 seconds')
}, 2000) // 2000 milliseconds = 2 seconds
```

#### setInterval() - Run repeatedly

```javascript
// Run every second
const intervalId = setInterval(() => {
  console.log('Tick')
}, 1000)

// Stop the interval
clearInterval(intervalId)
```

**Example from your code (mock real-time data):**
```javascript
subscribeRealtime(subscription: RealtimeSubscription): () => void {
  const intervalId = setInterval(() => {
    const newCandle = generateCandle()
    subscription.onRealtime(newCandle) // Send to chart
  }, 1000) // Update every second
  
  // Return cleanup function
  return () => {
    clearInterval(intervalId) // Stop updates
  }
}
```

---

### 9. Destructuring

Extract values from objects and arrays easily.

#### Object Destructuring:

```javascript
// Instead of:
const symbol = request.symbol
const resolution = request.resolution
const from = request.from
const to = request.to

// You can write:
const { symbol, resolution, from, to } = request
```

**Example from your code:**
```javascript
async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
  const { symbol, resolution, from, to } = request
  //      ↑ Extract all properties at once
  
  // Now use them directly
  console.log(symbol, resolution, from, to)
}
```

#### Array Destructuring:

```javascript
const numbers = [1, 2, 3, 4, 5]

const [first, second, ...rest] = numbers
// first = 1
// second = 2
// rest = [3, 4, 5]
```

---

### 10. Error Handling

Always handle errors to prevent crashes.

#### try/catch:

```javascript
try {
  // Code that might fail
  const response = await fetch('https://api.example.com/data')
  const data = await response.json()
  return data
} catch (error) {
  // Handle the error
  console.error('Failed to fetch data:', error)
  throw error // Or return a default value
}
```

**Example from your code:**
```javascript
async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
  try {
    const response = await fetch(buildUrl(request))
    
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`)
    }
    
    const data = await response.json()
    return data.candles
  } catch (error) {
    console.error('Failed to fetch history:', error)
    throw error
  }
}
```

---

## 🎓 Practice Exercises

### Exercise 1: Fetch Data
```javascript
// Fetch Bitcoin price from Bybit
async function fetchBitcoinPrice() {
  const url = 'https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT'
  
  try {
    // 1. Fetch data
    const response = await fetch(url)
    
    // 2. Parse JSON
    const data = await response.json()
    
    // 3. Extract price
    const price = data.result.list[0].lastPrice
    
    console.log(`Bitcoin price: $${price}`)
  } catch (error) {
    console.error('Error:', error)
  }
}

// Try it!
fetchBitcoinPrice()
```

### Exercise 2: WebSocket Connection
```javascript
// Connect to Bybit WebSocket
const ws = new WebSocket('wss://stream.bybit.com/v5/public/linear')

ws.onopen = () => {
  console.log('Connected!')
  
  // Subscribe to Bitcoin ticker
  ws.send(JSON.stringify({
    op: 'subscribe',
    args: ['tickers.BTCUSDT']
  }))
}

ws.onmessage = (event) => {
  const message = JSON.parse(event.data)
  console.log('Message:', message)
}

// Close after 10 seconds
setTimeout(() => {
  ws.close()
}, 10000)
```

### Exercise 3: Transform Data
```javascript
// Convert Bybit candle format to your app's format
const bybitCandles = [
  [1729900800000, "67500.50", "67600.00", "67400.00", "67550.25", "150.5"],
  [1729900860000, "67550.25", "67650.00", "67500.00", "67600.00", "200.3"]
]

const candles = bybitCandles.map(item => ({
  time: Number(item[0]) / 1000, // Convert ms to seconds
  open: Number(item[1]),
  high: Number(item[2]),
  low: Number(item[3]),
  close: Number(item[4]),
  volume: Number(item[5])
}))

console.log(candles)
```

---

## 🔗 Resources for Learning More

1. **JavaScript Promises:** https://javascript.info/promise-basics
2. **Async/Await:** https://javascript.info/async-await
3. **WebSocket API:** https://developer.mozilla.org/en-US/docs/Web/API/WebSocket
4. **Fetch API:** https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
5. **Array Methods:** https://javascript.info/array-methods
6. **TypeScript Handbook:** https://www.typescriptlang.org/docs/handbook/intro.html

---

## 💡 Tips

1. **Console is your friend:** Use `console.log()` everywhere to understand data flow
2. **Start small:** Test concepts in browser console before adding to your code
3. **Read error messages:** They usually tell you exactly what's wrong
4. **Use TypeScript:** Let the compiler catch errors for you
5. **Break it down:** If something is complex, break it into smaller functions

---

## 🎯 What You Learned

✅ How to fetch data asynchronously with `async/await`  
✅ How WebSockets work for real-time updates  
✅ How to use callbacks for event handling  
✅ How to work with JSON data  
✅ How to transform arrays with `map`, `filter`, `reduce`  
✅ How to handle errors properly  
✅ How to use TypeScript interfaces  

You're now ready to understand and modify the data streaming code in this project! 🚀
