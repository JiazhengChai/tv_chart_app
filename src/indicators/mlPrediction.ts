/**
 * ML Prediction Indicator
 * Displays sklearn model predictions on the TradingView chart
 * 
 * Note: This indicator requires manual refresh to update predictions.
 * Use the PredictionService directly for real-time streaming predictions.
 */

import type { SingleValueData } from 'lightweight-charts'
import type { IndicatorDefinition, IndicatorOptionsBase } from './types'

export interface MlPredictionOptions extends IndicatorOptionsBase {
  lookback: number
}

// Cache for prediction data to avoid recalculation
let cachedPredictions: SingleValueData[] = []

/**
 * Load predictions from cache
 * Call updateMlPredictionCache() to refresh the cache with new predictions
 */
export const mlPrediction: IndicatorDefinition<MlPredictionOptions> = {
  id: 'ml_prediction',
  name: 'ML Prediction (sklearn)',
  description: 'Machine learning price predictions using Python sklearn models. Requires training first via PredictionService.',
  defaults: {
    lookback: 20,
    color: '#00ff00',
  },
  buildSeriesOptions: (options) => ({
    color: options.color ?? '#00ff00',
    lineWidth: 2,
    lineStyle: 2, // Dashed line to distinguish from actual price
  }),
  calculate: (_candles, _options) => {
    // Return cached predictions
    // These must be updated externally using updateMlPredictionCache()
    return cachedPredictions
  },
}

/**
 * Update the prediction cache with new data
 * Call this function after fetching predictions from the Python service
 */
export const updateMlPredictionCache = (predictions: SingleValueData[]): void => {
  cachedPredictions = predictions
  console.log(`ML Prediction cache updated with ${predictions.length} points`)
}

/**
 * Get current cached predictions
 */
export const getMlPredictionCache = (): SingleValueData[] => {
  return cachedPredictions
}

/**
 * Clear prediction cache
 */
export const clearMlPredictionCache = (): void => {
  cachedPredictions = []
  console.log('ML Prediction cache cleared')
}
