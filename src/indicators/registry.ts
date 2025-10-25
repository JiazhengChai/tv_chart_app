import { simpleMovingAverage } from './sma'
import type { IndicatorDefinition, IndicatorOptionsBase } from './types'

type AnyIndicatorDefinition = IndicatorDefinition<IndicatorOptionsBase>

export const indicatorRegistry: Record<string, AnyIndicatorDefinition> = {
  [simpleMovingAverage.id]: simpleMovingAverage as unknown as AnyIndicatorDefinition,
}

export const listIndicators = (): AnyIndicatorDefinition[] => Object.values(indicatorRegistry)

export const getIndicator = (id: string): AnyIndicatorDefinition | undefined => indicatorRegistry[id]
