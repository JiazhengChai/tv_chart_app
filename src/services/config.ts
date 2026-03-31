// Default to relative paths so the Vite dev-server proxy handles routing to the
// backend.  In production, set the full URLs via VITE_API_BASE_URL /
// VITE_WS_BASE_URL environment variables.
const DEFAULT_HTTP_URL = '/api'
const DEFAULT_WS_URL = (() => {
  if (typeof window === 'undefined') return 'ws://localhost:5173/stream'
  const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${wsProtocol}://${window.location.host}/stream`
})()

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
