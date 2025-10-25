/**
 * Bybit Data Feed Implementation
 * 
 * This integrates real Bybit cryptocurrency exchange data into your chart.
 * 
 * BEGINNER NOTES:
 * - REST API: Used to fetch historical data (past candles)
 * - WebSocket: Used to stream live updates (new candles as they form)
 * - async/await: JavaScript syntax for handling asynchronous operations
 */

import type {
  Candle,
  DataFeed,
  HistoryRequest,
  RealtimeSubscription,
  Resolution,
} from '../types/trading'
import type { UTCTimestamp } from 'lightweight-charts'

// Bybit API endpoints (these are the official URLs)
const BYBIT_REST_API = 'https://api.bybit.com/v5/market/kline'
const BYBIT_WS_URL = 'wss://stream.bybit.com/v5/public/linear'

/**
 * Convert our app's resolution to Bybit's interval format
 * Both happen to use the same values, but this makes it explicit
 */
const resolutionToBybitInterval = (resolution: Resolution): string => {
  const mapping: Record<Resolution, string> = {
    '1': '1',     // 1 minute
    '5': '5',     // 5 minutes
    '15': '15',   // 15 minutes
    '60': '60',   // 1 hour
    '240': '240', // 4 hours
    'D': 'D',     // 1 day
  }
  return mapping[resolution]
}

/**
 * Convert our app's symbol to Bybit's format
 * Examples: BTC/USD → BTCUSD, ETH/USD → ETHUSDT
 */
const normalizeSymbol = (symbol: string): string => {
  // Remove slashes and convert to uppercase
  return symbol.replace('/', '').toUpperCase()
  
  // For Bybit linear contracts, you typically want USDT pairs
  // Example: If you want BTC, use "BTCUSDT"
}

/**
 * Convert Bybit's candle data to our app's format
 * 
 * Bybit returns: [startTime, open, high, low, close, volume, turnover]
 * We need: { time, open, high, low, close, volume }
 */
const convertBybitCandle = (bybitCandle: unknown[]): Candle => {
  return {
    time: Math.floor(Number(bybitCandle[0]) / 1000) as UTCTimestamp, // Bybit sends milliseconds, we need seconds
    open: Number(bybitCandle[1]),
    high: Number(bybitCandle[2]),
    low: Number(bybitCandle[3]),
    close: Number(bybitCandle[4]),
    volume: Number(bybitCandle[5]),
  }
}

export class BybitDataFeed implements DataFeed {
  /**
   * Fetch historical candles from Bybit REST API
   * 
   * This is called when:
   * - Chart first loads
   * - User zooms out and needs older data
   * - User switches timeframes
   */
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    const { symbol, resolution, from, to } = request
    
    // Build the API URL with parameters
    const url = new URL(BYBIT_REST_API)
    url.searchParams.set('category', 'linear') // Trading category (linear/inverse/spot)
    url.searchParams.set('symbol', normalizeSymbol(symbol))
    url.searchParams.set('interval', resolutionToBybitInterval(resolution))
    url.searchParams.set('start', String(from * 1000)) // Convert to milliseconds
    url.searchParams.set('end', String(to * 1000))     // Convert to milliseconds
    url.searchParams.set('limit', '200') // Max candles per request

    console.log('[Bybit] Fetching history:', url.toString())

    try {
      // Make the HTTP request
      const response = await fetch(url.toString())
      
      // Check if request was successful
      if (!response.ok) {
        throw new Error(`Bybit API error: ${response.status} ${response.statusText}`)
      }

      // Parse the JSON response
      const data = await response.json() as {
        retCode: number
        retMsg: string
        result: {
          list: unknown[][]
        }
      }

      // Check if Bybit returned an error
      if (data.retCode !== 0) {
        throw new Error(`Bybit API error: ${data.retMsg}`)
      }

      // Convert Bybit's format to our format
      const candles = data.result.list.map(convertBybitCandle)
      
      // Bybit returns candles in reverse order (newest first), so reverse them
      candles.reverse()

      console.log(`[Bybit] Received ${candles.length} candles`)
      return candles

    } catch (error) {
      console.error('[Bybit] Failed to fetch history:', error)
      throw error
    }
  }

  /**
   * Subscribe to real-time candle updates via WebSocket
   * 
   * This maintains a live connection to Bybit and calls onRealtime()
   * whenever a new candle update arrives.
   */
  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    const { symbol, resolution, onRealtime, onError } = subscription
    
    const bybitSymbol = normalizeSymbol(symbol)
    const bybitInterval = resolutionToBybitInterval(resolution)
    
    // The WebSocket topic to subscribe to
    const topic = `kline.${bybitInterval}.${bybitSymbol}`
    
    console.log('[Bybit] Subscribing to WebSocket:', topic)

    // Create WebSocket connection
    let ws: WebSocket | null = new WebSocket(BYBIT_WS_URL)
    let reconnectTimer: number | null = null
    let pingTimer: number | null = null

    /**
     * Send a subscribe message to Bybit
     * Format: { "op": "subscribe", "args": ["kline.1.BTCUSDT"] }
     */
    const subscribe = () => {
      if (ws?.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          op: 'subscribe',
          args: [topic],
        }))
      }
    }

    /**
     * Keep connection alive by sending ping messages
     * Bybit closes inactive connections after 30 seconds
     */
    const startPing = () => {
      pingTimer = setInterval(() => {
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ op: 'ping' }))
        }
      }, 20000) // Ping every 20 seconds
    }

    /**
     * Reconnect logic if connection drops
     */
    const reconnect = () => {
      console.log('[Bybit] Reconnecting...')
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (pingTimer) clearInterval(pingTimer)
      
      reconnectTimer = setTimeout(() => {
        ws = new WebSocket(BYBIT_WS_URL)
        setupWebSocket()
      }, 3000) // Reconnect after 3 seconds
    }

    /**
     * Set up WebSocket event handlers
     */
    const setupWebSocket = () => {
      if (!ws) return

      ws.onopen = () => {
        console.log('[Bybit] WebSocket connected')
        subscribe()
        startPing()
      }

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as {
            topic?: string
            data?: Array<{
              start: number
              open: string
              high: string
              low: string
              close: string
              volume: string
            }>
            op?: string
          }

          // Handle subscription confirmation
          if (message.op === 'subscribe') {
            console.log('[Bybit] Subscription confirmed')
            return
          }

          // Handle ping/pong
          if (message.op === 'pong') {
            return
          }

          // Handle candle updates
          if (message.topic === topic && message.data && message.data.length > 0) {
            const kline = message.data[0]
            
            const candle: Candle = {
              time: Math.floor(kline.start / 1000) as UTCTimestamp,
              open: Number(kline.open),
              high: Number(kline.high),
              low: Number(kline.low),
              close: Number(kline.close),
              volume: Number(kline.volume),
            }

            console.log('[Bybit] New candle update:', candle)
            onRealtime(candle)
          }
        } catch (error) {
          console.error('[Bybit] WebSocket message error:', error)
          onError?.(error)
        }
      }

      ws.onerror = (error) => {
        console.error('[Bybit] WebSocket error:', error)
        onError?.(error)
      }

      ws.onclose = () => {
        console.log('[Bybit] WebSocket closed')
        reconnect()
      }
    }

    // Initial setup
    setupWebSocket()

    /**
     * Cleanup function - called when chart is destroyed or symbol changes
     * This is IMPORTANT to prevent memory leaks!
     */
    return () => {
      console.log('[Bybit] Unsubscribing from WebSocket')
      
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (pingTimer) clearInterval(pingTimer)
      
      if (ws) {
        // Unsubscribe before closing
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            op: 'unsubscribe',
            args: [topic],
          }))
        }
        ws.close()
        ws = null
      }
    }
  }
}
