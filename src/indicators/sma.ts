import type { SingleValueData } from 'lightweight-charts'
import type { Candle } from '../types/trading'
import type { IndicatorDefinition, IndicatorOptionsBase } from './types'

export interface SmaOptions extends IndicatorOptionsBase {
  period: number
}

const calculateSmaPoints = (candles: Candle[], period: number): SingleValueData[] => {
  if (period <= 0) {
    return []
  }

  const values: SingleValueData[] = []
  let rollingSum = 0

  for (let i = 0; i < candles.length; i += 1) {
    rollingSum += candles[i].close

    if (i >= period) {
      rollingSum -= candles[i - period].close
    }

    if (i >= period - 1) {
      values.push({
        time: candles[i].time,
        value: Number((rollingSum / period).toFixed(5)),
      })
    }
  }

  return values
}

export const simpleMovingAverage: IndicatorDefinition<SmaOptions> = {
  id: 'sma',
  name: 'Simple Moving Average',
  description: 'Calculates the arithmetic mean of closing prices over a configurable window.',
  defaults: {
    period: 14,
    color: '#ff6d00',
  },
  buildSeriesOptions: (options) => ({
    color: options.color ?? '#ff6d00',
    lineWidth: 2,
  }),
  calculate: (candles, options) => {
    const period = Math.max(1, Math.floor(options.period))
    return calculateSmaPoints(candles, period)
  },
}
