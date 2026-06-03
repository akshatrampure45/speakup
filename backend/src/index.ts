import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import helmet from 'helmet'
import 'dotenv/config'
import coachRouter from './routes/coach.js'
import sessionRouter from './routes/session.js'

const app    = express()
const server = createServer(app)
const io     = new Server(server, {
  cors: {
    origin:  process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

const PORT = process.env.PORT || 3001

// ── Middleware ───────────────────────────────────────────────
app.use(helmet())
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }))
app.use(express.json())

// ── Routes ───────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'SpeakUp backend is running 🎤' })
})

app.use('/api/coach',   coachRouter)
app.use('/api/session', sessionRouter)

// ── Socket.io — real-time events ─────────────────────────────
io.on('connection', (socket) => {
  console.log(`✅ Client connected: ${socket.id}`)

  socket.on('session:start', (data) => {
    console.log('Session started:', data)
    socket.emit('session:ack', { message: 'Session started', timestamp: Date.now() })
  })

  socket.on('score:update', (scoreData) => {
    // Broadcast live score to same session room
    socket.broadcast.emit('score:update', scoreData)
  })

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`)
  })
})

// ── Start ─────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n🎤 SpeakUp Backend running on http://localhost:${PORT}`)
  console.log(`🔐 API Key loaded: ${process.env.ANTHROPIC_API_KEY ? '✅ Yes' : '⚠️  Not set yet'}`)
  console.log(`🌐 Frontend URL:   ${process.env.FRONTEND_URL}\n`)
})
