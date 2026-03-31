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
 * Loads candle data from public/data/{SYMBOL}.json (or .csv) and caches it.
 * Both fetchHistory and subscribeRealtime share a single in-flight load promise
 * so the data is only fetched once regardless of which method is called first.
 *
 * After all historical candles have been delivered, subscribeRealtime continues
 * generating synthetic ticks based on the last known price so the chart keeps
 * updating in real time.
 */
export class LocalDataFeed implements DataFeed {
  /** Resampled candle cache keyed by "${symbol}-${resolution}" */
  private cache: Map<string, Candle[]> = new Map()

  /** In-flight base-data promises keyed by symbol (prevents duplicate fetches) */
  private loadPromises: Map<string, Promise<Candle[]>> = new Map()

  /**
   * Load raw candles for a symbol (once) then resample + cache per resolution.
   * Returns the full candle array – no time-range filtering so data from any
   * date is always visible in the chart.
   */
  private async getCandles(symbol: string, resolution: Resolution): Promise<Candle[]> {
    const cacheKey = `${symbol}-${resolution}`
    const cached = this.cache.get(cacheKey)
    if (cached) return cached

    // Kick off (or reuse) a single in-flight load for the raw data
    if (!this.loadPromises.has(symbol)) {
      const load = async (): Promise<Candle[]> => {
        let base = await loadLocalJSON(symbol)
        if (base.length === 0) base = await loadLocalCSV(symbol)
        return base
      }
      this.loadPromises.set(symbol, load())
    }

    const baseCandles = await this.loadPromises.get(symbol)!
    if (baseCandles.length === 0) return []

    const resampled = resampleCandles(baseCandles, resolution)
    this.cache.set(cacheKey, resampled)
    console.log(`[Local] Cached ${resampled.length} candles for ${symbol} @ ${resolution}`)
    return resampled
  }

  /**
   * Load historical data from local files.
   * Returns all available candles (no time-range filter); the chart will
   * render whatever period the data covers.
   */
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    const { symbol, resolution } = request
    console.log('[Local] Fetching history for', symbol, resolution)
    const candles = await this.getCandles(symbol, resolution)
    console.log(`[Local] Returning ${candles.length} candles`)
    return candles
  }

  /**
   * Simulate real-time updates.
   *
   * Waits for the candle data to load (reusing the same promise as
   * fetchHistory), then generates synthetic ticks from the last known
   * close price at a one-second interval so the chart stays "live".
   */
  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    const { symbol, resolution, onRealtime } = subscription
    const step = resolutionToSeconds(resolution)
    let stopped = false
    let intervalId: ReturnType<typeof setInterval> | null = null

    this.getCandles(symbol, resolution)
      .then((candles) => {
        if (stopped) return

        const last = candles[candles.length - 1]
        let lastClose = last ? last.close : 100
        let lastTime = last ? (last.time as number) : Math.floor(Date.now() / 1000)

        intervalId = setInterval(() => {
          if (stopped) {
            clearInterval(intervalId!)
            return
          }

          // Generate a synthetic tick continuing from the last known price
          lastTime += step
          const drift = (Math.random() - 0.5) * lastClose * 0.003
          const open = lastClose
          const close = Math.max(0.01, open + drift)
          const high = Math.max(open, close) + Math.abs(drift) * 0.4
          const low = Math.min(open, close) - Math.abs(drift) * 0.4
          const candle: Candle = {
            time: lastTime as UTCTimestamp,
            open,
            high,
            low,
            close,
            volume: Math.random() * 200 + 50,
          }
          lastClose = close
          onRealtime(candle)
        }, 1500)
      })
      .catch(() => {
        // If loading fails, real-time simply stays silent
      })

    return () => {
      stopped = true
      if (intervalId) clearInterval(intervalId)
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
