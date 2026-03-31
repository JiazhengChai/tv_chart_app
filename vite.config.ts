import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy REST calls to the mock/custom backend (npm run mock-server)
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      // Proxy WebSocket connections to the same backend
      '/stream': {
        target: 'ws://localhost:4000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
