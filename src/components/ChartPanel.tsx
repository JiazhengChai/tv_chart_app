import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ColorType, createChart, CandlestickSeries, HistogramSeries, LineSeries } from 'lightweight-charts'
import type { IChartApi, ISeriesApi, LineSeriesPartialOptions } from 'lightweight-charts'
import type { Candle, DataFeed, Resolution } from '../types/trading'
import { resolutionToSeconds } from '../utils/resolution'
import type { IndicatorInstance } from '../indicators/types'
import { getIndicator, listIndicators } from '../indicators/registry'
import { simpleMovingAverage } from '../indicators/sma'
import './ChartPanel.css'

const DEFAULT_HISTORY_CANDLES = 300

/** Volume histogram occupies the bottom 20% of the chart */
const VOLUME_SCALE_TOP_MARGIN = 0.8
const VOLUME_BAR_BULLISH = 'rgba(38,166,154,0.3)'
const VOLUME_BAR_BEARISH = 'rgba(239,83,80,0.3)'

export interface ChartConfig {
  id: string
  symbol: string
  resolution: Resolution
}

export interface ChartPanelProps {
  config: ChartConfig
  dataFeed: DataFeed
  onConfigChange: (config: ChartConfig) => void
  onRemove?: () => void
}

const resolutionOptions: Resolution[] = ['1', '5', '15', '60', '240', 'D']

const resolutionLabels: Record<Resolution, string> = {
  '1': '1m',
  '5': '5m',
  '15': '15m',
  '60': '1h',
  '240': '4h',
  'D': '1D',
}

const ensureUppercaseSymbol = (symbol: string) => symbol.trim().toUpperCase()

const nowInSeconds = () => Math.floor(Date.now() / 1000)

const historyRange = (resolution: Resolution) => {
  const step = resolutionToSeconds(resolution)
  const to = nowInSeconds()
  const from = to - step * DEFAULT_HISTORY_CANDLES
  return { from, to }
}

const defaultIndicatorPalette: Record<string, string> = {
  [simpleMovingAverage.id]: '#ff6d00',
}

export const ChartPanel = ({ config, dataFeed, onConfigChange, onRemove }: ChartPanelProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const indicatorSeriesRef = useRef<Map<string, ISeriesApi<'Line'>>>(new Map())

  const [candles, setCandles] = useState<Candle[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [indicatorInstances, setIndicatorInstances] = useState<IndicatorInstance[]>([])

  const availableIndicators = useMemo(() => listIndicators(), [])
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string>(availableIndicators[0]?.id ?? '')
  const [indicatorPeriod, setIndicatorPeriod] = useState<number>(simpleMovingAverage.defaults.period)
  const [indicatorColor, setIndicatorColor] = useState<string>(defaultIndicatorPalette[selectedIndicatorId] ?? '#ff6d00')
  const selectedIndicatorDefinition = useMemo(() => getIndicator(selectedIndicatorId), [selectedIndicatorId])
  const indicatorFormDisabled = !selectedIndicatorDefinition

  useEffect(() => {
    if (!containerRef.current) {
      return
    }

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#0b1520' },
        textColor: '#d8dee9',
        fontSize: 12,
      },
      grid: {
        vertLines: { color: 'rgba(100, 100, 100, 0.1)' },
        horzLines: { color: 'rgba(100, 100, 100, 0.1)' },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: {
          top: 0.1,
          bottom: 0.15,
        },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
    })

    const candlestickOptions = {
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    }

    const candleSeries = chart.addSeries(CandlestickSeries, candlestickOptions)

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: VOLUME_SCALE_TOP_MARGIN, bottom: 0 },
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry || !chartRef.current) {
        return
      }
      const { width, height } = entry.contentRect
      chartRef.current.applyOptions({ width, height })
    })

    observer.observe(containerRef.current)

    const indicatorMap = indicatorSeriesRef.current

    return () => {
      observer.disconnect()
      indicatorMap.forEach((series) => {
        chart.removeSeries(series)
      })
      indicatorMap.clear()
      chart.remove()
      chartRef.current = null
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
    }
  }, [])

  useEffect(() => {
    let isSubscribed = true
    setIsLoading(true)
    setError(null)

    const { symbol, resolution } = config
    const range = historyRange(resolution)

    dataFeed
      .fetchHistory({
        symbol,
        resolution,
        from: range.from,
        to: range.to,
      })
      .then((history) => {
        if (!isSubscribed) {
          return
        }
        setCandles(history)
        setIsLoading(false)
      })
      .catch((fetchError: unknown) => {
        if (!isSubscribed) {
          return
        }
        setError(fetchError instanceof Error ? fetchError.message : 'Unable to load history data.')
        setIsLoading(false)
      })

    const unsubscribe = dataFeed.subscribeRealtime({
      symbol,
      resolution,
      onRealtime: (candle) => {
        setCandles((previous) => {
          if (!previous.length) {
            return [candle]
          }

          const last = previous[previous.length - 1]
          if (candle.time === last.time) {
            const next = [...previous]
            next[next.length - 1] = candle
            return next
          }

          return [...previous.slice(-DEFAULT_HISTORY_CANDLES + 1), candle]
        })
      },
      onError: (event) => {
        setError(
          event instanceof Error
            ? event.message
            : 'Realtime connection closed. Verify the WebSocket endpoint.',
        )
      },
    })

    return () => {
      isSubscribed = false
      unsubscribe()
    }
  }, [config, dataFeed])

  useEffect(() => {
    if (!candleSeriesRef.current) {
      return
    }
    // Sort candles in ascending order by time and remove duplicates
    const sortedCandles = [...candles].sort((a, b) => a.time - b.time)
    const uniqueCandles = sortedCandles.filter((candle, index, array) => {
      // Keep the last occurrence of each unique time
      return index === array.length - 1 || candle.time !== array[index + 1].time
    })
    candleSeriesRef.current.setData(uniqueCandles)

    // Update volume histogram
    if (volumeSeriesRef.current) {
      const volumeData = uniqueCandles.map((candle) => ({
        time: candle.time,
        value: candle.volume,
        color: candle.close >= candle.open ? VOLUME_BAR_BULLISH : VOLUME_BAR_BEARISH,
      }))
      volumeSeriesRef.current.setData(volumeData)
    }
  }, [candles])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) {
      return
    }

    const activeIds = new Set(indicatorInstances.map((instance) => instance.id))

    indicatorSeriesRef.current.forEach((series, id) => {
      if (!activeIds.has(id)) {
        chart.removeSeries(series)
        indicatorSeriesRef.current.delete(id)
      }
    })

    indicatorInstances.forEach((instance) => {
      if (indicatorSeriesRef.current.has(instance.id)) {
        return
      }

      const customOptions = instance.definition.buildSeriesOptions?.(instance.options)
      const lineOptions = customOptions ?? {
        color: instance.options.color ?? '#ff6d00',
        lineWidth: 2,
      }

      const series = chart.addSeries(LineSeries, lineOptions as LineSeriesPartialOptions)
      indicatorSeriesRef.current.set(instance.id, series)
    })
  }, [indicatorInstances])

  useEffect(() => {
    indicatorInstances.forEach((instance) => {
      const series = indicatorSeriesRef.current.get(instance.id)
      if (!series) {
        return
      }
      const data = instance.definition.calculate(candles, instance.options)
      // Sort indicator data in ascending order by time and remove duplicates
      const sortedData = [...data].sort((a, b) => (a.time as number) - (b.time as number))
      const uniqueData = sortedData.filter((item, index, array) => {
        // Keep the last occurrence of each unique time
        return index === array.length - 1 || item.time !== array[index + 1].time
      })
      series.setData(uniqueData)
    })
  }, [candles, indicatorInstances])

  useEffect(() => {
    if (!selectedIndicatorDefinition) {
      return
    }
    const defaultColor = selectedIndicatorDefinition.defaults.color ?? '#ff6d00'
    setIndicatorColor(defaultColor)
    if ('period' in selectedIndicatorDefinition.defaults && typeof selectedIndicatorDefinition.defaults.period === 'number') {
      setIndicatorPeriod(selectedIndicatorDefinition.defaults.period)
    }
  }, [selectedIndicatorDefinition])

  const handleSymbolChange = (event: ChangeEvent<HTMLInputElement>) => {
    const symbol = ensureUppercaseSymbol(event.target.value)
    onConfigChange({ ...config, symbol })
  }

  const handleResolutionChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onConfigChange({ ...config, resolution: event.target.value as Resolution })
  }

  const handleIndicatorSubmit = (event: FormEvent) => {
    event.preventDefault()
    const definition = selectedIndicatorDefinition
    if (!definition) {
      return
    }

    const instanceId = `${definition.id}-${Date.now()}`
    const options = {
      ...definition.defaults,
      color: indicatorColor,
    } as typeof definition.defaults

    if ('period' in options) {
      ;(options as typeof definition.defaults & { period: number }).period = indicatorPeriod
    }

    setIndicatorInstances((previous) => [
      ...previous,
      {
        id: instanceId,
        definition,
        options,
      },
    ])
  }

  const removeIndicator = (id: string) => {
    setIndicatorInstances((previous) => previous.filter((indicator) => indicator.id !== id))
  }

  return (
    <div className="chart-panel">
      <header className="chart-panel__toolbar">
        <div className="chart-panel__group">
          <label className="chart-panel__label" htmlFor={`symbol-${config.id}`}>
            Symbol
          </label>
          <input
            id={`symbol-${config.id}`}
            className="chart-panel__input"
            value={config.symbol}
            onChange={handleSymbolChange}
          />
        </div>
        <div className="chart-panel__group">
          <label className="chart-panel__label" htmlFor={`resolution-${config.id}`}>
            Resolution
          </label>
          <select
            id={`resolution-${config.id}`}
            className="chart-panel__select"
            value={config.resolution}
            onChange={handleResolutionChange}
          >
            {resolutionOptions.map((resolution) => (
              <option key={resolution} value={resolution}>
                {resolutionLabels[resolution]}
              </option>
            ))}
          </select>
        </div>
        <form className="chart-panel__indicator" onSubmit={handleIndicatorSubmit}>
          <label className="chart-panel__label" htmlFor={`indicator-${config.id}`}>
            Indicator
          </label>
          <select
            id={`indicator-${config.id}`}
            className="chart-panel__select"
            value={selectedIndicatorId}
            onChange={(event) => setSelectedIndicatorId(event.target.value)}
          >
            {availableIndicators.map((indicator) => (
              <option key={indicator.id} value={indicator.id}>
                {indicator.name}
              </option>
            ))}
          </select>
          {selectedIndicatorDefinition && 'period' in selectedIndicatorDefinition.defaults && (
            <input
              type="number"
              min={1}
              className="chart-panel__input chart-panel__input--number"
              value={indicatorPeriod}
              onChange={(event) => setIndicatorPeriod(Number(event.target.value) || 1)}
              title="SMA Period"
            />
          )}
          <input
            type="color"
            className="chart-panel__color"
            value={indicatorColor}
            onChange={(event) => setIndicatorColor(event.target.value)}
            title="Indicator color"
          />
          <button type="submit" className="chart-panel__button" disabled={indicatorFormDisabled}>
            Add
          </button>
        </form>
        <button type="button" className="chart-panel__button chart-panel__button--danger" onClick={onRemove}>
          Remove
        </button>
      </header>
      <section ref={containerRef} className="chart-panel__chart" />
      <footer className="chart-panel__footer">
        {isLoading && <span>Loading data…</span>}
        {error && <span className="chart-panel__error">{error}</span>}
        {!isLoading && !error && candles.length > 0 && (() => {
          const last = candles[candles.length - 1]
          const prev = candles.length > 1 ? candles[candles.length - 2] : last
          const change = last.close - prev.close
          const pct = prev.close !== 0 ? (change / prev.close) * 100 : 0
          const isUp = change >= 0
          return (
            <span className={`chart-panel__price ${isUp ? 'chart-panel__price--up' : 'chart-panel__price--down'}`}>
              {last.close.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              {' '}
              <span className="chart-panel__price-change">
                {isUp ? '+' : ''}{change.toFixed(2)} ({isUp ? '+' : ''}{pct.toFixed(2)}%)
              </span>
              {' '}
              <span className="chart-panel__volume-label">Vol: {last.volume.toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>
            </span>
          )
        })()}
        {!isLoading && !error && indicatorInstances.length > 0 && (
          <ul className="chart-panel__indicator-list">
            {indicatorInstances.map((indicator) => (
              <li key={indicator.id}>
                <span>{indicator.definition.name}</span>
                {'period' in indicator.options &&
                  typeof (indicator.options as { period?: number }).period === 'number' && (
                    <span className="chart-panel__indicator-meta">
                      period {(indicator.options as { period: number }).period}
                    </span>
                  )}
                <button
                  type="button"
                  className="chart-panel__button chart-panel__button--ghost"
                  onClick={() => removeIndicator(indicator.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </footer>
    </div>
  )
}
