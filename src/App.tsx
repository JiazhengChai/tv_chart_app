import { useMemo, useState } from 'react'
import { ChartPanel, type ChartConfig } from './components/ChartPanel'
import { getDataFeed } from './services/dataFeedFactory'
import { USE_MOCK_DATA } from './services/config'
import './App.css'

const initialCharts: ChartConfig[] = [
  { id: 'chart-1', symbol: 'AAPL', resolution: '15' },
  { id: 'chart-2', symbol: 'BTCUSD', resolution: '5' },
]

function App() {
  const [charts, setCharts] = useState<ChartConfig[]>(initialCharts)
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

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__intro">
          <h1>Trading Dashboard</h1>
          <p>Stream custom symbols, overlay custom indicators, and manage multiple charts in real time.</p>
          <span className="app__mode">Data mode: {USE_MOCK_DATA ? 'Mock data service' : 'External API'}</span>
        </div>
        <button type="button" className="app__add-chart" onClick={addChart}>
          Add Chart
        </button>
      </header>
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
    </div>
  )
}

export default App
