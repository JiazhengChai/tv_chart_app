import { USE_MOCK_DATA, DATA_FEED_TYPE } from './config'
import { HttpWebSocketDataFeed } from './dataFeed'
import { MockDataFeed } from './mockDataFeed'
import { BybitDataFeed } from './bybitDataFeed'
import { LocalDataFeed } from './localDataFeed'
import type { DataFeed } from '../types/trading'

let singletonFeed: DataFeed | null = null

/**
 * Data Feed Factory
 * 
 * This creates the appropriate data feed based on your configuration.
 * Available options:
 * - 'mock': Generates random data (good for testing)
 * - 'bybit': Connects to Bybit exchange (real cryptocurrency data)
 * - 'local': Loads data from local JSON/CSV files
 * - 'custom': Your own HTTP/WebSocket server
 */
export const getDataFeed = (): DataFeed => {
  if (!singletonFeed) {
    // If USE_MOCK_DATA is true, always use mock feed (backward compatible)
    if (USE_MOCK_DATA) {
      console.log('[DataFeed] Using MockDataFeed')
      singletonFeed = new MockDataFeed()
    } else {
      // Otherwise, use the specified feed type
      switch (DATA_FEED_TYPE) {
        case 'bybit':
          console.log('[DataFeed] Using BybitDataFeed')
          singletonFeed = new BybitDataFeed()
          break
        case 'local':
          console.log('[DataFeed] Using LocalDataFeed')
          singletonFeed = new LocalDataFeed()
          break
        case 'custom':
          console.log('[DataFeed] Using Custom HttpWebSocketDataFeed')
          singletonFeed = new HttpWebSocketDataFeed()
          break
        default:
          console.warn(`[DataFeed] Unknown type '${DATA_FEED_TYPE}', falling back to MockDataFeed`)
          singletonFeed = new MockDataFeed()
      }
    }
  }
  return singletonFeed
}

/**
 * Reset the singleton (useful for testing or switching feeds)
 */
export const resetDataFeed = (): void => {
  singletonFeed = null
}
