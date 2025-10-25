/**
 * Local Data Feed Implementation
 * 
 * This shows how to stream data from local sources like:
 * - JSON files
 * - CSV files
 * - Your own database
 * - Any custom data source
 * 
 * BEGINNER NOTES:
 * - This is useful for testing, backtesting, or replaying scenarios
 * - You can load data from files and "stream" it to the chart
 * - Great for learning without relying on external APIs
 */

import type {
  Candle,
  DataFeed,
  HistoryRequest,
  RealtimeSubscription,
  Resolution,
} from '../types/trading'
import type { UTCTimestamp } from 'lightweight-charts'
import { resolutionToSeconds } from '../utils/resolution'

/**
 * Example: Load data from a JSON file
 * 
 * You can create a file like: public/data/BTCUSD.json
 * Format: Array of candles
 */
const loadLocalJSON = async (symbol: string): Promise<Candle[]> => {
  try {
    // Fetch from public folder (Vite serves this automatically)
    const response = await fetch(`/data/${symbol}.json`)
    if (!response.ok) {
      throw new Error(`File not found: /data/${symbol}.json`)
    }
    
    const data = await response.json()
    console.log(`[Local] Loaded ${data.length} candles from JSON`)
    return data as Candle[]
  } catch (error) {
    console.error('[Local] Failed to load JSON:', error)
    return []
  }
}

/**
 * Example: Parse CSV data
 * 
 * CSV format: time,open,high,low,close,volume
 */
const parseCSV = (csvText: string): Candle[] => {
  const lines = csvText.trim().split('\n')
  const candles: Candle[] = []
  
  // Skip header row
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',')
    if (parts.length >= 6) {
      candles.push({
        time: Number(parts[0]) as UTCTimestamp,
        open: Number(parts[1]),
        high: Number(parts[2]),
        low: Number(parts[3]),
        close: Number(parts[4]),
        volume: Number(parts[5]),
      })
    }
  }
  
  console.log(`[Local] Parsed ${candles.length} candles from CSV`)
  return candles
}

/**
 * Example: Load data from CSV file
 */
const loadLocalCSV = async (symbol: string): Promise<Candle[]> => {
  try {
    const response = await fetch(`/data/${symbol}.csv`)
    if (!response.ok) {
      throw new Error(`File not found: /data/${symbol}.csv`)
    }
    
    const csvText = await response.text()
    return parseCSV(csvText)
  } catch (error) {
    console.error('[Local] Failed to load CSV:', error)
    return []
  }
}

/**
 * Filter candles by time range
 */
const filterByTimeRange = (
  candles: Candle[],
  from: number,
  to: number
): Candle[] => {
  return candles.filter(c => c.time >= from && c.time <= to)
}

/**
 * Downsample candles to a different resolution
 * Example: Convert 1-minute candles to 5-minute candles
 */
const resampleCandles = (
  candles: Candle[],
  targetResolution: Resolution
): Candle[] => {
  if (candles.length === 0) return []
  
  const intervalSeconds = resolutionToSeconds(targetResolution)
  const resampled: Candle[] = []
  let currentBucket: Candle[] = []
  let bucketStartTime = 0
  
  for (const candle of candles) {
    const candleBucket = Math.floor(candle.time / intervalSeconds) * intervalSeconds
    
    if (candleBucket !== bucketStartTime) {
      // New bucket - aggregate previous bucket
      if (currentBucket.length > 0) {
        resampled.push(aggregateCandles(currentBucket, bucketStartTime as UTCTimestamp))
      }
      currentBucket = []
      bucketStartTime = candleBucket
    }
    
    currentBucket.push(candle)
  }
  
  // Don't forget the last bucket
  if (currentBucket.length > 0) {
    resampled.push(aggregateCandles(currentBucket, bucketStartTime as UTCTimestamp))
  }
  
  return resampled
}

/**
 * Combine multiple candles into one
 */
const aggregateCandles = (candles: Candle[], time: UTCTimestamp): Candle => {
  return {
    time,
    open: candles[0].open,
    high: Math.max(...candles.map(c => c.high)),
    low: Math.min(...candles.map(c => c.low)),
    close: candles[candles.length - 1].close,
    volume: candles.reduce((sum, c) => sum + c.volume, 0),
  }
}

/**
 * Local Data Feed Implementation
 * 
 * This caches loaded data and simulates real-time updates by
 * replaying historical data at a faster speed.
 */
export class LocalDataFeed implements DataFeed {
  private cache: Map<string, Candle[]> = new Map()
  
  /**
   * Load historical data from local files
   */
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    const { symbol, resolution, from, to } = request
    const cacheKey = `${symbol}-${resolution}`
    
    console.log('[Local] Fetching history:', request)
    
    // Check cache first
    let allCandles = this.cache.get(cacheKey)
    
    if (!allCandles) {
      // Try to load from JSON first, fallback to CSV
      allCandles = await loadLocalJSON(symbol)
      
      if (allCandles.length === 0) {
        allCandles = await loadLocalCSV(symbol)
      }
      
      // If we have data, resample if needed and cache it
      if (allCandles.length > 0) {
        // Assume loaded data is in base resolution (e.g., 1 minute)
        // Resample to target resolution if different
        const resampledCandles = resampleCandles(allCandles, resolution)
        this.cache.set(cacheKey, resampledCandles)
        allCandles = resampledCandles
      }
    }
    
    // Filter by time range
    const candles = filterByTimeRange(allCandles, from, to)
    console.log(`[Local] Returning ${candles.length} candles`)
    
    return candles
  }

  /**
   * Simulate real-time updates
   * 
   * This replays historical data as if it's happening live.
   * Useful for testing and backtesting.
   */
  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    const { symbol, resolution, onRealtime } = subscription
    const cacheKey = `${symbol}-${resolution}`
    
    console.log('[Local] Starting simulated real-time stream')
    
    // Get cached candles
    const candles = this.cache.get(cacheKey) || []
    if (candles.length === 0) {
      console.warn('[Local] No cached data for real-time simulation')
      return () => {}
    }
    
    // Start from the last candle and simulate updates
    let currentIndex = Math.max(0, candles.length - 50) // Start 50 candles from the end
    const intervalMs = 1000 // Update every second for demo purposes
    
    const intervalId = setInterval(() => {
      if (currentIndex < candles.length) {
        const candle = candles[currentIndex]
        console.log('[Local] Simulated update:', candle)
        onRealtime(candle)
        currentIndex++
      } else {
        // Reached end of data - you could loop back or stop
        console.log('[Local] Reached end of local data')
        clearInterval(intervalId)
      }
    }, intervalMs)
    
    // Cleanup function
    return () => {
      console.log('[Local] Stopping simulated stream')
      clearInterval(intervalId)
    }
  }
}

/**
 * ============================================
 * EXAMPLE DATA FILES
 * ============================================
 * 
 * Create these files in your public/data/ folder:
 * 
 * 1. public/data/BTCUSD.json
 * ```json
 * [
 *   {
 *     "time": 1729900800,
 *     "open": 67500.50,
 *     "high": 67600.00,
 *     "low": 67400.00,
 *     "close": 67550.25,
 *     "volume": 150.5
 *   },
 *   {
 *     "time": 1729900860,
 *     "open": 67550.25,
 *     "high": 67650.00,
 *     "low": 67500.00,
 *     "close": 67600.00,
 *     "volume": 200.3
 *   }
 * ]
 * ```
 * 
 * 2. public/data/BTCUSD.csv
 * ```csv
 * time,open,high,low,close,volume
 * 1729900800,67500.50,67600.00,67400.00,67550.25,150.5
 * 1729900860,67550.25,67650.00,67500.00,67600.00,200.3
 * ```
 * 
 * ============================================
 * HOW TO GET REAL DATA
 * ============================================
 * 
 * You can download historical data from:
 * 1. Cryptocompare: https://min-api.cryptocompare.com/
 * 2. CoinGecko: https://www.coingecko.com/
 * 3. Download from Bybit/Binance and convert to JSON/CSV
 * 4. Use Python scripts to fetch and save data
 * 
 * Example Python script to download Bybit data:
 * ```python
 * import requests
 * import json
 * 
 * url = "https://api.bybit.com/v5/market/kline"
 * params = {
 *     "category": "linear",
 *     "symbol": "BTCUSDT",
 *     "interval": "1",
 *     "limit": 1000
 * }
 * 
 * response = requests.get(url, params=params)
 * data = response.json()
 * 
 * # Convert to your format
 * candles = []
 * for item in data['result']['list']:
 *     candles.append({
 *         "time": int(item[0]) // 1000,
 *         "open": float(item[1]),
 *         "high": float(item[2]),
 *         "low": float(item[3]),
 *         "close": float(item[4]),
 *         "volume": float(item[5])
 *     })
 * 
 * # Save to file
 * with open('BTCUSD.json', 'w') as f:
 *     json.dump(candles, f, indent=2)
 * ```
 */
