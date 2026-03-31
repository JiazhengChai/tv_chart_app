import type { SingleValueData } from 'lightweight-charts'
import type { Candle } from '../types/trading'
import type { IndicatorDefinition, IndicatorOptionsBase } from './types'

export interface EmaOptions extends IndicatorOptionsBase {
  period: number
}

const calculateEmaPoints = (candles: Candle[], period: number): SingleValueData[] => {
  if (period <= 0 || candles.length === 0) {
    return []
  }

  const values: SingleValueData[] = []
  const multiplier = 2 / (period + 1)

  // Start with SMA of the first `period` candles as the initial EMA value
  let sum = 0
  for (let i = 0; i < Math.min(period, candles.length); i += 1) {
    sum += candles[i].close
  }

  if (candles.length < period) {
    return []
  }

  let ema = sum / period
  values.push({ time: candles[period - 1].time, value: Number(ema.toFixed(5)) })

  for (let i = period; i < candles.length; i += 1) {
    ema = (candles[i].close - ema) * multiplier + ema
    values.push({ time: candles[i].time, value: Number(ema.toFixed(5)) })
  }

  return values
}

export const exponentialMovingAverage: IndicatorDefinition<EmaOptions> = {
  id: 'ema',
  name: 'Exponential Moving Average',
  description: 'Gives more weight to recent prices, making it more responsive to new information.',
  defaults: {
    period: 14,
    color: '#2196f3',
  },
  buildSeriesOptions: (options) => ({
    color: options.color ?? '#2196f3',
    lineWidth: 2,
  }),
  calculate: (candles, options) => {
    const period = Math.max(1, Math.floor(options.period))
    return calculateEmaPoints(candles, period)
  },
}
