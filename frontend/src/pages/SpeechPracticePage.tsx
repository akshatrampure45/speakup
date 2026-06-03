import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CameraFeed, { type CameraFeedHandle } from '@/components/features/speech/CameraFeed'
import LiveStats, { type StatValues } from '@/components/features/speech/LiveStats'
import AIFeedback from '@/components/features/speech/AIFeedback'
import { saveSession, calcOverallScore } from '@/stores/sessionStore'
import { useUserStore } from '@/stores/userStore'

export default function SpeechPracticePage() {
  const [isSessionActive, setIsSessionActive] = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [showSaved, setShowSaved] = useState(false)

  const timerRef    = useRef<ReturnType<typeof setInterval> | null>(null)
  const cameraRef   = useRef<CameraFeedHandle>(null)
  const tipsRef     = useRef<string[]>([])
  const statsRef    = useRef<StatValues>({ confidence: 72, eyeContact: 85, pace: 60, volume: 78 })
  const timelineRef = useRef<{ minute: number; confidence: number; eyeContact: number; pace: number; volume: number }[]>([])

  const { addXP, completeSession } = useUserStore()

  // Timer + per-minute timeline snapshot
  useEffect(() => {
    if (isSessionActive) {
      timerRef.current = setInterval(() => {
        setSessionTime(t => {
          const next = t + 1
          // Save a timeline snapshot every 60 seconds
          if (next % 60 === 0) {
            timelineRef.current.push({
              minute:     Math.floor(next / 60),
              ...statsRef.current,
            })
          }
          return next
        })
      }, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isSessionActive])

  const handleStatsUpdate = useCallback((stats: StatValues) => {
    statsRef.current = stats
  }, [])

  const handleTipReceived = useCallback((tip: string) => {
    if (!tipsRef.current.includes(tip)) {
      tipsRef.current.push(tip)
    }
  }, [])

  const handleStartSession = () => {
    tipsRef.current = []
    timelineRef.current = []
    setSessionTime(0)
    setIsSessionActive(true)
  }

  const handleEndSession = async () => {
    setIsSessionActive(false)

    const duration = sessionTime
    if (duration < 5) return // Don't save very short sessions

    // Capture thumbnail
    const thumbnail = cameraRef.current?.captureSnapshot() ?? ''

    const stats = statsRef.current
    const overallScore = calcOverallScore(stats)

    // Save to IndexedDB
    await saveSession({
      date:         new Date().toISOString(),
      duration,
      scenario:     'Speech Practice',
      thumbnail,
      overallScore,
      stats,
      timeline:     timelineRef.current,
      tips:         [...tipsRef.current],
      fillerWords:  [],
    })

    // Award XP
    addXP(Math.floor(overallScore * 0.5 + duration * 0.1))
    completeSession()

    // Show saved toast
    setShowSaved(true)
    setTimeout(() => setShowSaved(false), 3000)
  }

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-extrabold" style={{ fontFamily: 'Syne, sans-serif' }}>
              Speech Practice 🎤
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>
              Real-time AI feedback on your delivery, clarity, and presence.
            </p>
          </div>
          {isSessionActive && (
            <div className="card px-5 py-3 text-center">
              <div className="text-2xl font-mono font-bold" style={{ color: 'var(--accent)' }}>
                {formatTime(sessionTime)}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Session Time</div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            <CameraFeed ref={cameraRef} isActive={isSessionActive} />
            <div className="flex gap-3 mt-4">
              {!isSessionActive ? (
                <button className="btn-primary flex-1 py-4 text-lg" onClick={handleStartSession}>
                  Start Session 🚀
                </button>
              ) : (
                <button
                  className="btn-ghost flex-1 py-4 text-lg"
                  style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                  onClick={handleEndSession}
                >
                  End Session ■
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <LiveStats isActive={isSessionActive} onStatsUpdate={handleStatsUpdate} />
            <AIFeedback isActive={isSessionActive} onTipReceived={handleTipReceived} />
          </div>
        </div>

        {/* Saved toast */}
        <AnimatePresence>
          {showSaved && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              className="fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl font-semibold text-white flex items-center gap-3 shadow-2xl"
              style={{ background: 'var(--green)', zIndex: 999 }}
            >
              ✅ Session saved to history!
              <span style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>
                Check Dashboard → History
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
