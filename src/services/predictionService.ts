/**
 * Prediction Service - Bridges JavaScript with Python sklearn prediction server
 * Handles training, predictions, and real-time streaming of ML predictions
 */

import type { Candle } from '../types/trading'
import type { UTCTimestamp } from 'lightweight-charts'
import { io, Socket } from 'socket.io-client'

const PREDICTION_API_URL = 'http://localhost:5000/api'
const PREDICTION_WS_URL = 'http://localhost:5000'

export interface PredictionPoint {
  time: UTCTimestamp
  value: number
  actual?: number
}

export interface TrainingResult {
  success: boolean
  score?: number
  features?: string[]
  samples?: number
  error?: string
}

export interface PredictionResult {
  success: boolean
  symbol?: string
  prediction?: number
  time?: number
  current_price?: number
  error?: string
}

export interface BatchPredictionResult {
  success: boolean
  symbol?: string
  predictions?: PredictionPoint[]
  error?: string
}

export class PredictionService {
  private socket: Socket | null = null
  private isConnected = false

  /**
   * Train a model with historical data
   */
  async trainModel(
    symbol: string,
    candles: Candle[],
    lookback = 20
  ): Promise<TrainingResult> {
    try {
      const response = await fetch(`${PREDICTION_API_URL}/train`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbol,
          candles,
          lookback,
        }),
      })

      if (!response.ok) {
        throw new Error(`Training failed with status ${response.status}`)
      }

      const result = (await response.json()) as TrainingResult
      return result
    } catch (error) {
      console.error('Training error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Get a single prediction for the next price
   */
  async predict(symbol: string, candles: Candle[]): Promise<PredictionResult> {
    try {
      const response = await fetch(`${PREDICTION_API_URL}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbol,
          candles,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        return {
          success: false,
          error: errorData.error || `Prediction failed with status ${response.status}`,
        }
      }

      const result = (await response.json()) as PredictionResult
      return result
    } catch (error) {
      console.error('Prediction error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Get batch predictions for historical data (useful for backtesting and visualization)
   */
  async batchPredict(
    symbol: string,
    candles: Candle[],
    lookback = 20
  ): Promise<BatchPredictionResult> {
    try {
      const response = await fetch(`${PREDICTION_API_URL}/batch_predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbol,
          candles,
          lookback,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        return {
          success: false,
          error: errorData.error || `Batch prediction failed with status ${response.status}`,
        }
      }

      const result = (await response.json()) as BatchPredictionResult
      
      // Convert time values to UTCTimestamp
      if (result.success && result.predictions) {
        result.predictions = result.predictions.map(p => ({
          ...p,
          time: p.time as UTCTimestamp,
        }))
      }
      
      return result
    } catch (error) {
      console.error('Batch prediction error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Connect to WebSocket for real-time predictions
   */
  connect(
    onPrediction: (prediction: PredictionResult) => void,
    onError?: (error: unknown) => void
  ): void {
    if (this.socket && this.isConnected) {
      console.warn('Already connected to prediction WebSocket')
      return
    }

    this.socket = io(PREDICTION_WS_URL, {
      transports: ['websocket', 'polling'],
    })

    this.socket.on('connect', () => {
      console.log('Connected to prediction WebSocket')
      this.isConnected = true
    })

    this.socket.on('connected', (data) => {
      console.log('Prediction server ready:', data)
    })

    this.socket.on('prediction', (data: PredictionResult) => {
      onPrediction(data)
    })

    this.socket.on('prediction_error', (data: { error: string }) => {
      console.error('Prediction error:', data.error)
      onError?.(new Error(data.error))
    })

    this.socket.on('disconnect', () => {
      console.log('Disconnected from prediction WebSocket')
      this.isConnected = false
    })

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error)
      this.isConnected = false
      onError?.(error)
    })
  }

  /**
   * Subscribe to real-time predictions for a symbol
   */
  subscribePredictions(symbol: string, initialCandles: Candle[]): void {
    if (!this.socket || !this.isConnected) {
      throw new Error('Not connected to prediction WebSocket. Call connect() first.')
    }

    this.socket.emit('subscribe_predictions', {
      symbol,
      candles: initialCandles,
    })
  }

  /**
   * Send new candle data to get updated prediction
   */
  updateCandle(symbol: string, recentCandles: Candle[]): void {
    if (!this.socket || !this.isConnected) {
      console.warn('Not connected to prediction WebSocket')
      return
    }

    this.socket.emit('update_candle', {
      symbol,
      candles: recentCandles,
    })
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.isConnected = false
      console.log('Disconnected from prediction service')
    }
  }

  /**
   * Check if connected to WebSocket
   */
  isWebSocketConnected(): boolean {
    return this.isConnected
  }

  /**
   * Check if prediction server is healthy
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${PREDICTION_API_URL}/health`)
      return response.ok
    } catch (error) {
      console.error('Health check failed:', error)
      return false
    }
  }
}

// Export singleton instance
export const predictionService = new PredictionService()
