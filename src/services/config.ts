const DEFAULT_HTTP_URL = 'http://localhost:4000/api'
const DEFAULT_WS_URL = 'ws://localhost:4000/stream'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_HTTP_URL
export const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL ?? DEFAULT_WS_URL

/**
 * Data Feed Configuration
 * 
 * USE_MOCK_DATA: If true, always use mock data (legacy option)
 * DATA_FEED_TYPE: Choose which data feed to use
 *   - 'mock': Generate random data
 *   - 'bybit': Connect to Bybit exchange
 *   - 'local': Load from local JSON/CSV files
 *   - 'custom': Use your own HTTP/WebSocket server
 */
export const USE_MOCK_DATA = (import.meta.env.VITE_USE_MOCK_DATA ?? 'true') === 'true'
export const DATA_FEED_TYPE = (import.meta.env.VITE_DATA_FEED_TYPE ?? 'mock') as 'mock' | 'bybit' | 'local' | 'custom'
