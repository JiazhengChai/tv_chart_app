import type { UTCTimestamp } from 'lightweight-charts'

export type Resolution = '1' | '5' | '15' | '60' | '240' | 'D'

export interface Candle {
  time: UTCTimestamp
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface HistoryRequest {
  symbol: string
  resolution: Resolution
  from: number
  to: number
}

export interface RealtimeSubscription {
  symbol: string
  resolution: Resolution
  onRealtime: (candle: Candle) => void
  onError?: (error: unknown) => void
}

export interface DataFeed {
  fetchHistory(request: HistoryRequest): Promise<Candle[]>
  subscribeRealtime(subscription: RealtimeSubscription): () => void
}
