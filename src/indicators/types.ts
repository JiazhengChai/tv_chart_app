import type { DeepPartial, ISeriesApi, LineSeriesPartialOptions, SingleValueData } from 'lightweight-charts'
import type { Candle } from '../types/trading'

export interface IndicatorOptionsBase {
  color?: string
}

export interface IndicatorDefinition<TOptions extends IndicatorOptionsBase = IndicatorOptionsBase> {
  id: string
  name: string
  description?: string
  defaults: TOptions
  buildSeriesOptions?: (options: TOptions) => DeepPartial<LineSeriesPartialOptions>
  calculate: (candles: Candle[], options: TOptions) => SingleValueData[]
}

export interface IndicatorInstance<TOptions extends IndicatorOptionsBase = IndicatorOptionsBase> {
  id: string
  definition: IndicatorDefinition<TOptions>
  options: TOptions
  series?: ISeriesApi<'Line'>
}
