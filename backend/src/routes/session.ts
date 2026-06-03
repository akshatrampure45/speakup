import { Router, Request, Response } from 'express'

const router = Router()

// POST /api/session/save
// Saves session results (Phase 1: just acknowledges, Phase 2: saves to Supabase)
router.post('/save', (req: Request, res: Response) => {
  const { userId, score, duration, metrics } = req.body

  // Phase 1: just return success
  // Phase 2: save to Supabase here
  console.log('Session saved:', { userId, score, duration })

  res.json({
    success: true,
    message: 'Session recorded',
    xpEarned: Math.floor((score || 0) * 10),
  })
})

// GET /api/session/leaderboard
router.get('/leaderboard', (_req: Request, res: Response) => {
  // Phase 1: return mock data
  // Phase 2: fetch from Supabase
  res.json({
    leaderboard: [
      { rank: 1, name: 'Priya S.',  score: 94, sessions: 42 },
      { rank: 2, name: 'Rohan M.',  score: 91, sessions: 38 },
      { rank: 3, name: 'Aisha K.',  score: 88, sessions: 29 },
    ],
  })
})

export default router
