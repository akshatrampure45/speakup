import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

const TOPICS = [
  'Why social media is good for society',
  'The best superpower to have',
  'Why everyone should learn to cook',
  'Is technology making us lazy?',
  'My dream travel destination',
  'Why reading books is important',
  'The most important skill for the future',
  'Should schools teach financial literacy?',
  'Why exercise is the best medicine',
  'The impact of AI on jobs',
]

export default function SixtySecondPitchGame() {
  const navigate = useNavigate()
  const [phase,    setPhase]    = useState<'intro' | 'countdown' | 'playing' | 'result'>('intro')
  const [topic,    setTopic]    = useState('')
  const [elapsed,  setElapsed]  = useState(0)
  const [countdown, setCountdown] = useState(3)
  const [wordCount, setWordCount] = useState(0)
  const [transcript, setTranscript] = useState('')

  const timerRef       = useRef<ReturnType<typeof setInterval> | null>(null)
  const recognitionRef = useRef<any>(null)
  const startTimeRef   = useRef(0)

  const pickTopic = () => TOPICS[Math.floor(Math.random() * TOPICS.length)]

  const startGame = () => {
    setTopic(pickTopic())
    setElapsed(0)
    setWordCount(0)
    setTranscript('')
    setCountdown(3)
    setPhase('countdown')

    // 3 second countdown
    let count = 3
    const cdInterval = setInterval(() => {
      count--
      setCountdown(count)
      if (count <= 0) {
        clearInterval(cdInterval)
        beginSpeaking()
      }
    }, 1000)
  }

  const beginSpeaking = () => {
    setPhase('playing')
    startTimeRef.current = Date.now()

    // Speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition()
      recognition.continuous     = true
      recognition.interimResults = true
      recognition.lang           = 'en-US'
      recognitionRef.current     = recognition

      recognition.onresult = (e: any) => {
        const text = Array.from(e.results as any[])
          .map((r: any) => r[0].transcript).join(' ')
        setTranscript(text)
        setWordCount(text.trim().split(/\s+/).filter(Boolean).length)
      }
      recognition.start()
    }

    // Timer — stop at exactly 60s
    timerRef.current = setInterval(() => {
      const el = Math.floor((Date.now() - startTimeRef.current) / 1000)
      setElapsed(el)
      if (el >= 60) endGame(el)
    }, 100)
  }

  const endGame = (finalTime?: number) => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (recognitionRef.current) { try { recognitionRef.current.stop() } catch {} }
    setElapsed(finalTime ?? elapsed)
    setPhase('result')
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (recognitionRef.current) { try { recognitionRef.current.stop() } catch {} }
    }
  }, [])

  // Scoring
  const timingScore = (() => {
    const diff = Math.abs(elapsed - 60)
    if (diff <= 2)  return 100
    if (diff <= 5)  return 85
    if (diff <= 10) return 70
    if (diff <= 15) return 50
    return Math.max(0, 40 - diff)
  })()

  const paceScore = (() => {
    const wpm = wordCount / (elapsed / 60)
    if (wpm >= 120 && wpm <= 160) return 100
    if (wpm >= 100 && wpm <= 180) return 80
    if (wpm >= 80  && wpm <= 200) return 60
    return 40
  })()

  const totalScore   = Math.round((timingScore * 0.6 + paceScore * 0.4))
  const scoreColor   = totalScore >= 80 ? '#22c55e' : totalScore >= 60 ? '#f97316' : '#ef4444'
  const progressPct  = Math.min(100, (elapsed / 60) * 100)
  const progressColor = elapsed > 60 ? '#ef4444' : elapsed >= 55 ? '#f97316' : 'var(--accent)'

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button onClick={() => navigate('/games')} className="mb-6 text-sm flex items-center gap-2"
          style={{ color: 'var(--text-muted)' }}>← Back to Games</button>

        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
          60-Second Pitch ⏱️
        </h1>
        <p className="mb-8" style={{ color: 'var(--text-muted)' }}>
          Speak about a topic for exactly 60 seconds. Stop as close to 60 as possible!
        </p>

        {/* INTRO */}
        {phase === 'intro' && (
          <motion.div className="flex flex-col gap-4">
            <div className="card p-6">
              <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>How to play</h3>
              <ul className="text-sm flex flex-col gap-2" style={{ color: 'var(--text-muted)' }}>
                <li>🎲 You'll get a random topic</li>
                <li>🗣️ Speak about it for exactly 60 seconds</li>
                <li>⏹️ Press Stop when you think 60 seconds is up</li>
                <li>🏆 Score based on timing accuracy + speaking pace</li>
              </ul>
            </div>
            <button className="btn-primary py-4 text-lg" onClick={startGame}>Get Topic & Start ⏱️</button>
          </motion.div>
        )}

        {/* COUNTDOWN */}
        {phase === 'countdown' && (
          <motion.div className="flex flex-col items-center gap-6">
            <div className="card p-6 w-full text-center">
              <div className="text-sm mb-2 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Your Topic</div>
              <div className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{topic}</div>
            </div>
            <motion.div
              key={countdown}
              initial={{ scale: 1.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-9xl font-extrabold"
              style={{ color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
              {countdown > 0 ? countdown : 'GO!'}
            </motion.div>
          </motion.div>
        )}

        {/* PLAYING */}
        {phase === 'playing' && (
          <motion.div className="flex flex-col gap-4">
            <div className="card p-6 text-center">
              <div className="text-sm mb-1 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Topic</div>
              <div className="text-xl font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>{topic}</div>

              {/* Progress bar */}
              <div className="h-3 rounded-full mb-3" style={{ background: 'var(--bg-elevated)' }}>
                <motion.div className="h-full rounded-full transition-all"
                  style={{ width: `${progressPct}%`, background: progressColor }} />
              </div>

              <div className="text-5xl font-extrabold font-mono"
                style={{ color: progressColor, fontFamily: 'Syne, sans-serif' }}>
                {elapsed}s
              </div>
              <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                {elapsed < 55 ? `${60 - elapsed} seconds to go` : elapsed < 60 ? '⚡ Almost there!' : '⛔ Over time!'}
              </div>
            </div>

            <div className="card p-4 flex justify-between items-center">
              <span style={{ color: 'var(--text-muted)' }}>Words spoken</span>
              <span className="font-bold text-xl" style={{ color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
                {wordCount}
              </span>
            </div>

            <div className="card p-4">
              <div className="text-xs mb-2 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Transcript</div>
              <p className="text-sm" style={{ color: 'var(--text-primary)', minHeight: 40 }}>
                {transcript || 'Start speaking about your topic...'}
              </p>
            </div>

            <button className="btn-primary py-4 text-lg" onClick={() => endGame()}>
              Stop! ⏹️
            </button>
          </motion.div>
        )}

        {/* RESULT */}
        {phase === 'result' && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
            <div className="card p-8 text-center">
              <div className="text-6xl font-extrabold mb-1"
                style={{ color: scoreColor, fontFamily: 'Syne, sans-serif' }}>{totalScore}</div>
              <div className="text-xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>
                {totalScore >= 90 ? '🏆 Perfect!' : totalScore >= 70 ? '✅ Great job!' : '💪 Keep practicing!'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="card p-4 text-center">
                <div className="text-3xl font-extrabold mb-1"
                  style={{ color: timingScore >= 80 ? '#22c55e' : '#f97316', fontFamily: 'Syne, sans-serif' }}>
                  {elapsed}s
                </div>
                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  You stopped at {elapsed}s (target: 60s)
                </div>
                <div className="text-xs mt-1" style={{ color: 'var(--accent)' }}>
                  Timing score: {timingScore}%
                </div>
              </div>
              <div className="card p-4 text-center">
                <div className="text-3xl font-extrabold mb-1"
                  style={{ color: paceScore >= 80 ? '#22c55e' : '#f97316', fontFamily: 'Syne, sans-serif' }}>
                  {Math.round(wordCount / (elapsed / 60))} WPM
                </div>
                <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Speaking pace</div>
                <div className="text-xs mt-1" style={{ color: 'var(--accent)' }}>Pace score: {paceScore}%</div>
              </div>
            </div>

            <div className="flex gap-3">
              <button className="btn-primary flex-1 py-3" onClick={startGame}>Try Again 🔄</button>
              <button className="btn-ghost flex-1 py-3" onClick={() => navigate('/games')}>Back to Games</button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
