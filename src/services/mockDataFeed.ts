import type { Candle, DataFeed, HistoryRequest, RealtimeSubscription } from '../types/trading'
import type { UTCTimestamp } from 'lightweight-charts'
import { resolutionToSeconds } from '../utils/resolution'

const BASE_PRICE = 100
const VOLATILITY = 1.5

const seedFromSymbol = (symbol: string): number => {
  let hash = 0
  for (let i = 0; i < symbol.length; i += 1) {
    hash = (hash + symbol.charCodeAt(i) * (i + 17)) % 9973
  }
  return BASE_PRICE + (hash % 50)
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const nextCandle = (time: number, prevClose: number): Candle => {
  const drift = (Math.random() - 0.5) * VOLATILITY
  const open = prevClose
  const close = clamp(open + drift, 1, Number.MAX_SAFE_INTEGER)
  const high = Math.max(open, close) + Math.abs(drift * 0.6)
  const low = Math.min(open, close) - Math.abs(drift * 0.6)
  const volume = Math.random() * 200 + 50

  return {
    time: Math.floor(time) as UTCTimestamp,
    open,
    high,
    low,
    close,
    volume,
  }
}

const generateHistory = (request: HistoryRequest): Candle[] => {
  const { from, to, resolution, symbol } = request
  const step = resolutionToSeconds(resolution)
  const candles: Candle[] = []

  const count = Math.max(1, Math.floor((to - from) / step))
  let currentTime = from
  let lastClose = seedFromSymbol(symbol)

  for (let i = 0; i < count; i += 1) {
    currentTime += step
    const candle = nextCandle(currentTime, lastClose)
    candles.push(candle)
    lastClose = candle.close
  }

  return candles
}

export class MockDataFeed implements DataFeed {
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    return generateHistory(request)
  }

  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    const { resolution, onRealtime, symbol } = subscription
    const step = resolutionToSeconds(resolution)
    let lastClose = seedFromSymbol(symbol)
    let lastTime = Math.floor(Date.now() / 1000)

    const intervalId = setInterval(() => {
      lastTime += step
      const candle = nextCandle(lastTime, lastClose)
      lastClose = candle.close
      onRealtime(candle)
    }, Math.max(1, Math.min(step * 1000, 1500)))

    return () => {
      clearInterval(intervalId)
    }
  }
}
