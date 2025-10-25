/**
 * INTEGRATION EXAMPLE: How to add ML Predictions to your App
 * 
 * This shows you how to integrate the PredictionExample component
 * into your existing App.tsx
 */

import { useMemo, useState } from 'react'
import { ChartPanel, type ChartConfig } from './components/ChartPanel'
import { PredictionExample } from './components/PredictionExample'
import { getDataFeed } from './services/dataFeedFactory'
import { USE_MOCK_DATA } from './services/config'
import type { Candle } from './types/trading'
import './App.css'

const initialCharts: ChartConfig[] = [
  { id: 'chart-1', symbol: 'AAPL', resolution: '15' },
  { id: 'chart-2', symbol: 'BTCUSD', resolution: '5' },
]

function App() {
  const [charts, setCharts] = useState<ChartConfig[]>(initialCharts)
  const [candleData, setCandleData] = useState<Candle[]>([])
  const [showPredictions, setShowPredictions] = useState(false)
  const dataFeed = useMemo(() => getDataFeed(), [])

  const updateChart = (config: ChartConfig) => {
    setCharts((current) => current.map((chart) => (chart.id === config.id ? config : chart)))
  }

  const removeChart = (chartId: string) => {
    setCharts((current) => current.filter((chart) => chart.id !== chartId))
  }

  const addChart = () => {
    setCharts((current) => {
      const nextIndex = current.length + 1
      return [
        ...current,
        {
          id: `chart-${Date.now()}`,
          symbol: `ASSET${nextIndex}`,
          resolution: '15',
        },
      ]
    })
  }

  // Load candle data for predictions
  // In a real app, you'd get this from your chart or data feed
  const loadCandleData = async (symbol: string) => {
    try {
      const now = Math.floor(Date.now() / 1000)
      const from = now - 86400 * 30 // Last 30 days
      
      const candles = await dataFeed.fetchHistory({
        symbol,
        resolution: '60', // 1 hour
        from,
        to: now,
      })
      
      setCandleData(candles)
    } catch (error) {
      console.error('Failed to load candle data:', error)
    }
  }

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__intro">
          <h1>Trading Dashboard with ML Predictions</h1>
          <p>Stream custom symbols, overlay indicators, and get ML predictions!</p>
          <span className="app__mode">Data mode: {USE_MOCK_DATA ? 'Mock data service' : 'External API'}</span>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            type="button" 
            className="app__add-chart" 
            onClick={() => {
              setShowPredictions(!showPredictions)
              if (!showPredictions && candleData.length === 0) {
                loadCandleData('BTCUSD')
              }
            }}
          >
            {showPredictions ? 'Hide' : 'Show'} ML Predictions
          </button>
          <button type="button" className="app__add-chart" onClick={addChart}>
            Add Chart
          </button>
        </div>
      </header>

      {/* ML Prediction Panel */}
      {showPredictions && (
        <div style={{ padding: '20px', backgroundColor: '#f5f5f5' }}>
          <PredictionExample
            symbol="BTCUSD"
            candles={candleData}
            onPredictionUpdate={(pred) => console.log('Prediction updated:', pred)}
          />
        </div>
      )}

      <main className="app__grid">
        {charts.map((chart) => (
          <ChartPanel
            key={chart.id}
            config={chart}
            dataFeed={dataFeed}
            onConfigChange={updateChart}
            onRemove={() => removeChart(chart.id)}
          />
        ))}
        {charts.length === 0 && (
          <div className="app__empty">
            <p>No charts yet.</p>
            <button type="button" className="app__add-chart" onClick={addChart}>
              Create your first chart
            </button>
          </div>
        )}
      </main>

      {/* Instructions */}
      {showPredictions && (
        <div style={{ 
          position: 'fixed', 
          bottom: '20px', 
          right: '20px', 
          backgroundColor: 'white',
          padding: '15px',
          borderRadius: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          maxWidth: '300px'
        }}>
          <h4 style={{ margin: '0 0 10px 0' }}>🤖 ML Predictions</h4>
          <p style={{ fontSize: '12px', margin: '0 0 5px 0' }}>
            Make sure Python server is running:
          </p>
          <code style={{ 
            display: 'block', 
            background: '#f5f5f5', 
            padding: '8px', 
            borderRadius: '4px',
            fontSize: '11px'
          }}>
            npm run predict-server
          </code>
          <button 
            onClick={() => setShowPredictions(false)}
            style={{ 
              marginTop: '10px', 
              padding: '5px 10px',
              fontSize: '12px'
            }}
          >
            Close
          </button>
        </div>
      )}
    </div>
  )
}

export default App

/**
 * USAGE INSTRUCTIONS:
 * 
 * 1. Replace your current App.tsx with this file, OR
 * 2. Copy the relevant parts you need:
 *    - Import PredictionExample component
 *    - Add state for candleData and showPredictions
 *    - Add the prediction panel UI
 * 
 * 3. Make sure Python server is running:
 *    npm run predict-server
 * 
 * 4. Click "Show ML Predictions" button
 * 5. Click "Train Model" in the panel
 * 6. Predictions will appear on your chart as green dashed line!
 */
