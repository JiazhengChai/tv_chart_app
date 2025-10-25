import type { Resolution } from '../types/trading'

const SECONDS_IN_MINUTE = 60
const MINUTES_IN_HOUR = 60
const HOURS_IN_DAY = 24

export const resolutionToSeconds = (resolution: Resolution): number => {
  switch (resolution) {
    case '1':
      return SECONDS_IN_MINUTE
    case '5':
      return 5 * SECONDS_IN_MINUTE
    case '15':
      return 15 * SECONDS_IN_MINUTE
    case '60':
      return MINUTES_IN_HOUR * SECONDS_IN_MINUTE
    case '240':
      return 4 * MINUTES_IN_HOUR * SECONDS_IN_MINUTE
    case 'D':
      return HOURS_IN_DAY * MINUTES_IN_HOUR * SECONDS_IN_MINUTE
    default:
      return SECONDS_IN_MINUTE
  }
}
