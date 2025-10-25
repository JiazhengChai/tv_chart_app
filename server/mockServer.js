import express from 'express'
import { createServer } from 'http'
import cors from 'cors'
import { WebSocket, WebSocketServer } from 'ws'

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000

const SECONDS_IN_MINUTE = 60
const MINUTES_IN_HOUR = 60
const HOURS_IN_DAY = 24

const resolutionToSeconds = (resolution) => {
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

const seedFromSymbol = (symbol) => {
  let hash = 0
  for (let i = 0; i < symbol.length; i += 1) {
    hash = (hash + symbol.charCodeAt(i) * (i + 13)) % 9973
  }
  return 100 + (hash % 50)
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

const nextCandle = (time, prevClose) => {
  const drift = (Math.random() - 0.5) * 1.5
  const open = prevClose
  const close = clamp(open + drift, 1, Number.MAX_SAFE_INTEGER)
  const high = Math.max(open, close) + Math.abs(drift * 0.6)
  const low = Math.min(open, close) - Math.abs(drift * 0.6)
  const volume = Math.random() * 200 + 50

  return {
    time: Math.floor(time),
    open,
    high,
    low,
    close,
    volume,
  }
}

const buildHistory = ({ symbol, resolution, from, to }) => {
  const step = resolutionToSeconds(resolution)
  const candles = []
  const parsedFrom = Number(from)
  const parsedTo = Number(to)
  const count = Math.max(1, Math.floor((parsedTo - parsedFrom) / step))
  let currentTime = parsedFrom
  let lastClose = seedFromSymbol(symbol)

  for (let i = 0; i < count; i += 1) {
    currentTime += step
    const candle = nextCandle(currentTime, lastClose)
    candles.push(candle)
    lastClose = candle.close
  }

  return candles
}

const app = express()
app.use(cors())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.get('/api/history', (req, res) => {
  const { symbol = 'AAPL', resolution = '15', from, to } = req.query
  const now = Math.floor(Date.now() / 1000)
  const rangeFrom = from ? Number(from) : now - resolutionToSeconds(resolution) * 300
  const rangeTo = to ? Number(to) : now

  const candles = buildHistory({ symbol, resolution, from: rangeFrom, to: rangeTo })
  res.json({ candles })
})

const server = createServer(app)

const wss = new WebSocketServer({ server, path: '/stream' })

wss.on('connection', (socket, request) => {
  const requestUrl = new URL(request.url ?? '', `http://localhost:${PORT}`)
  const symbol = (requestUrl.searchParams.get('symbol') ?? 'AAPL').toUpperCase()
  const resolution = requestUrl.searchParams.get('resolution') ?? '15'
  const step = resolutionToSeconds(resolution)

  let lastClose = seedFromSymbol(symbol)
  let lastTime = Math.floor(Date.now() / 1000)

  const sendCandle = () => {
    lastTime += step
    const candle = nextCandle(lastTime, lastClose)
    lastClose = candle.close

    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(candle))
    }
  }

  const interval = setInterval(sendCandle, Math.max(500, Math.min(step * 1000, 1500)))

  socket.on('close', () => {
    clearInterval(interval)
  })

  socket.on('error', () => {
    clearInterval(interval)
  })
})

server.listen(PORT, () => {
  console.log(`Mock trading server listening on http://localhost:${PORT}`)
})
