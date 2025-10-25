/**
 * Example: Complete ML Prediction Integration
 * 
 * This example shows how to:
 * 1. Train a model with your chart's historical data
 * 2. Display predictions on the chart
 * 3. Set up real-time streaming predictions
 * 
 * Copy this code into your React component or adapt it for your needs
 */

import { useEffect, useState } from 'react'
import { predictionService } from '../services/predictionService'
import { updateMlPredictionCache } from '../indicators/mlPrediction'
import type { Candle } from '../types/trading'

interface PredictionExampleProps {
  symbol: string
  candles: Candle[]
  onPredictionUpdate?: (prediction: number) => void
}

export function PredictionExample({ symbol, candles, onPredictionUpdate }: PredictionExampleProps) {
  const [status, setStatus] = useState<'idle' | 'training' | 'trained' | 'error'>('idle')
  const [modelScore, setModelScore] = useState<number | null>(null)
  const [latestPrediction, setLatestPrediction] = useState<number | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Step 1: Train the model
  const handleTrainModel = async () => {
    setStatus('training')
    setError(null)

    try {
      console.log('Training model with', candles.length, 'candles...')
      
      const result = await predictionService.trainModel(symbol, candles, 20)

      if (result.success) {
        setModelScore(result.score ?? null)
        setStatus('trained')
        console.log('✓ Model trained successfully!')
        console.log('  R² Score:', result.score)
        console.log('  Features:', result.features)
        
        // Automatically load predictions after training
        await loadBatchPredictions()
      } else {
        setStatus('error')
        setError(result.error ?? 'Training failed')
        console.error('Training failed:', result.error)
      }
    } catch (err) {
      setStatus('error')
      setError(err instanceof Error ? err.message : 'Unknown error')
      console.error('Training error:', err)
    }
  }

  // Step 2: Load batch predictions and display on chart
  const loadBatchPredictions = async () => {
    try {
      console.log('Loading batch predictions...')
      
      const result = await predictionService.batchPredict(symbol, candles, 20)

      if (result.success && result.predictions) {
        console.log('✓ Got', result.predictions.length, 'predictions')
        
        // Update the indicator cache - this will display predictions on chart
        updateMlPredictionCache(result.predictions)
        
        // Update latest prediction
        const latest = result.predictions[result.predictions.length - 1]
        if (latest) {
          setLatestPrediction(latest.value)
          onPredictionUpdate?.(latest.value)
        }
      } else {
        console.error('Batch prediction failed:', result.error)
      }
    } catch (err) {
      console.error('Batch prediction error:', err)
    }
  }

  // Step 3: Set up real-time predictions via WebSocket
  const setupRealtimePredictions = () => {
    console.log('Setting up real-time predictions...')
    
    predictionService.connect(
      (prediction) => {
        console.log('Real-time prediction received:', prediction.prediction)
        
        if (prediction.prediction !== undefined) {
          setLatestPrediction(prediction.prediction)
          onPredictionUpdate?.(prediction.prediction)
        }
      },
      (err) => {
        console.error('WebSocket error:', err)
        setIsConnected(false)
      }
    )

    setIsConnected(true)

    // Subscribe to predictions for this symbol
    const recentCandles = candles.slice(-20)
    predictionService.subscribePredictions(symbol, recentCandles)
    
    console.log('✓ Real-time predictions active')
  }

  const handleDisconnect = () => {
    predictionService.disconnect()
    setIsConnected(false)
    console.log('Disconnected from prediction service')
  }

  // Simulate sending new candle when data updates
  useEffect(() => {
    if (isConnected && candles.length > 0) {
      const recentCandles = candles.slice(-20)
      predictionService.updateCandle(symbol, recentCandles)
    }
  }, [candles, symbol, isConnected])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      predictionService.disconnect()
    }
  }, [])

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '8px', margin: '10px' }}>
      <h2>ML Prediction Control Panel</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <h3>Status: <span style={{ color: status === 'trained' ? 'green' : 'orange' }}>{status}</span></h3>
        {modelScore !== null && (
          <p>Model R² Score: <strong>{modelScore.toFixed(4)}</strong></p>
        )}
        {latestPrediction !== null && (
          <p>Latest Prediction: <strong>{latestPrediction.toFixed(2)}</strong></p>
        )}
        {error && (
          <p style={{ color: 'red' }}>Error: {error}</p>
        )}
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          onClick={handleTrainModel}
          disabled={status === 'training' || candles.length < 20}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            cursor: candles.length < 20 ? 'not-allowed' : 'pointer',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px'
          }}
        >
          {status === 'training' ? 'Training...' : 'Train Model'}
        </button>

        <button
          onClick={loadBatchPredictions}
          disabled={status !== 'trained'}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            cursor: status !== 'trained' ? 'not-allowed' : 'pointer',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '4px'
          }}
        >
          Refresh Predictions
        </button>

        <button
          onClick={setupRealtimePredictions}
          disabled={status !== 'trained' || isConnected}
          style={{
            padding: '10px 20px',
            fontSize: '16px',
            cursor: (status !== 'trained' || isConnected) ? 'not-allowed' : 'pointer',
            backgroundColor: '#FF9800',
            color: 'white',
            border: 'none',
            borderRadius: '4px'
          }}
        >
          {isConnected ? 'Connected ✓' : 'Connect Real-time'}
        </button>

        {isConnected && (
          <button
            onClick={handleDisconnect}
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              cursor: 'pointer',
              backgroundColor: '#f44336',
              color: 'white',
              border: 'none',
              borderRadius: '4px'
            }}
          >
            Disconnect
          </button>
        )}
      </div>

      <div style={{ marginTop: '20px', fontSize: '14px', color: '#666' }}>
        <h4>Instructions:</h4>
        <ol>
          <li>Click "Train Model" to train with historical data (need 20+ candles)</li>
          <li>Predictions will automatically appear on the chart as a green dashed line</li>
          <li>Click "Connect Real-time" for live prediction updates</li>
          <li>The indicator updates as new data arrives</li>
        </ol>
        
        <p><strong>Note:</strong> Make sure the Python prediction server is running:</p>
        <code style={{ 
          display: 'block', 
          background: '#f5f5f5', 
          padding: '10px', 
          borderRadius: '4px',
          marginTop: '5px'
        }}>
          npm run predict-server
        </code>
      </div>
    </div>
  )
}

/**
 * Quick Start Usage:
 * 
 * import { PredictionExample } from './components/PredictionExample'
 * 
 * function App() {
 *   const [candles, setCandles] = useState<Candle[]>([])
 *   
 *   // ... fetch your candle data ...
 *   
 *   return (
 *     <div>
 *       <PredictionExample 
 *         symbol="BTCUSD"
 *         candles={candles}
 *         onPredictionUpdate={(pred) => console.log('New prediction:', pred)}
 *       />
 *       
 *       // Your chart component here
 *     </div>
 *   )
 * }
 */
