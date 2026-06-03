import { Router, Request, Response } from 'express'
import Anthropic from '@anthropic-ai/sdk'

const router = Router()

// Only create client if key exists
const getClient = () => {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not set in .env')
  }
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
}

// POST /api/coach/feedback
// Sends session metrics to Claude and streams back coaching feedback
router.post('/feedback', async (req: Request, res: Response) => {
  const { metrics, scenario } = req.body as {
    metrics: {
      eyeContact: number
      posture: number
      pace: number
      volume: number
      fillerWords: string[]
      duration: number
    }
    scenario?: string
  }

  if (!metrics) {
    return res.status(400).json({ error: 'metrics are required' })
  }

  try {
    const client = getClient()

    const prompt = `You are SpeakUp, an expert AI public speaking coach. 
A user just completed a ${scenario || 'general'} speaking session with these results:
- Eye contact: ${metrics.eyeContact}%
- Posture score: ${metrics.posture}%  
- Speaking pace: ${metrics.pace} WPM
- Volume consistency: ${metrics.volume}%
- Filler words detected: ${metrics.fillerWords.join(', ') || 'none'}
- Session duration: ${metrics.duration} seconds

Provide warm, encouraging, and actionable coaching feedback in 3-4 sentences. 
Focus on their biggest strength and one specific improvement. Be concise and motivating.`

    // Set headers for streaming
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Transfer-Encoding', 'chunked')

    const stream = client.messages.stream({
      model:      'claude-3-5-haiku-20241022',
      max_tokens: 300,
      messages:   [{ role: 'user', content: prompt }],
    })

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        res.write(chunk.delta.text)
      }
    }

    res.end()
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    if (!res.headersSent) {
      res.status(500).json({ error: message })
    }
  }
})

export default router
