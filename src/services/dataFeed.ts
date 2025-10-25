import { API_BASE_URL, WS_BASE_URL } from './config'
import type {
  Candle,
  DataFeed,
  HistoryRequest,
  RealtimeSubscription,
} from '../types/trading'
import type { UTCTimestamp } from 'lightweight-charts'

const buildHistoryUrl = (request: HistoryRequest) => {
  const url = new URL(`${API_BASE_URL}/history`)
  url.searchParams.set('symbol', request.symbol)
  url.searchParams.set('resolution', request.resolution)
  url.searchParams.set('from', String(request.from))
  url.searchParams.set('to', String(request.to))
  return url
}

const normaliseCandle = (value: Record<string, unknown>): Candle => {
  const timeValue = Number(value.time)
  if (!Number.isFinite(timeValue)) {
    throw new Error('Invalid candle time received from the data service.')
  }

  const baseCandle: Candle = {
    time: Math.floor(timeValue) as UTCTimestamp,
    open: Number(value.open ?? value.o ?? 0),
    high: Number(value.high ?? value.h ?? 0),
    low: Number(value.low ?? value.l ?? 0),
    close: Number(value.close ?? value.c ?? 0),
    volume: Number(value.volume ?? value.v ?? 0),
  }

  return baseCandle
}

export class HttpWebSocketDataFeed implements DataFeed {
  async fetchHistory(request: HistoryRequest): Promise<Candle[]> {
    const response = await fetch(buildHistoryUrl(request))
    if (!response.ok) {
      throw new Error(`History request failed with status ${response.status}`)
    }

    const payload = (await response.json()) as unknown
    if (!payload || typeof payload !== 'object') {
      return []
    }

    const candles = Array.isArray((payload as Record<string, unknown>).candles)
      ? ((payload as { candles: Record<string, unknown>[] }).candles)
      : Array.isArray(payload)
        ? (payload as Record<string, unknown>[])
        : []

    return candles.map(normaliseCandle)
  }

  subscribeRealtime(subscription: RealtimeSubscription): () => void {
    const { symbol, resolution, onRealtime, onError } = subscription
    const wsUrl = new URL(WS_BASE_URL)
    wsUrl.searchParams.set('symbol', symbol)
    wsUrl.searchParams.set('resolution', resolution)

    const socket = new WebSocket(wsUrl)

    socket.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as Record<string, unknown>
        onRealtime(normaliseCandle(payload))
      } catch (error) {
        onError?.(error)
      }
    }

    socket.onerror = (event) => {
      onError?.(event)
    }

    return () => {
      socket.close()
    }
  }
}
