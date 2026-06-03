import { useRef, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useEyeContact } from '@/hooks/useEyeContact'
import { saveSession } from '@/stores/sessionStore'
import { useUserStore } from '@/stores/userStore'

function ScoreRing({ score, size = 160 }: { score: number; size?: number }) {
  const radius       = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const offset       = circumference - (score / 100) * circumference
  const color        = score >= 70 ? '#22c55e' : score >= 45 ? '#f97316' : '#ef4444'
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="var(--bg-elevated)" strokeWidth={8} />
        <motion.circle cx={size/2} cy={size/2} r={radius} fill="none"
          stroke={color} strokeWidth={8} strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.4, ease: 'easeOut' }} />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-extrabold" style={{ color, fontFamily: 'Syne, sans-serif' }}>{score}%</span>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Eye Contact</span>
      </div>
    </div>
  )
}

function getTip(score: number, isLooking: boolean): string {
  if (!isLooking && score < 30) return "👀 Look directly at the camera lens — imagine it's a person's eyes"
  if (!isLooking) return "📍 Try to keep your gaze on the camera, not the screen"
  if (score < 50) return "💡 Good start! Aim to look at camera 70%+ of the time"
  if (score < 70) return "✨ Getting better! Maintain steady eye contact for more impact"
  if (score < 85) return "🎯 Great eye contact! You're building strong audience connection"
  return "⭐ Excellent! Your eye contact is at a professional level"
}

export default function EyeContactPage() {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [isActive,    setIsActive]    = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [showSaved,   setShowSaved]   = useState(false)
  const [mediaReady,  setMediaReady]  = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const { addXP, completeSession } = useUserStore()

  const eyeStats = useEyeContact({
    isActive: isActive && mediaReady,
    videoElement: videoRef.current,
    canvasElement: canvasRef.current,
  })

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => setSessionTime(t => t + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isActive])

  const startSession = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: 'user' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadeddata = () => setMediaReady(true)
      }
      setSessionTime(0)
      setIsActive(true)
    } catch {
      alert('Camera access denied. Please allow camera access and try again.')
    }
  }

  const endSession = async () => {
    setIsActive(false)
    setMediaReady(false)
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    if (videoRef.current) videoRef.current.srcObject = null
    if (canvasRef.current) canvasRef.current.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    if (sessionTime < 5) return
    const score = eyeStats.sessionAverage
    await saveSession({
      date: new Date().toISOString(), duration: sessionTime, scenario: 'Eye Contact Training',
      thumbnail: '', overallScore: score,
      stats: { eyeContact: score, confidence: score, pace: 0, volume: 0 },
      timeline: [], tips: [getTip(score, score > 55)], fillerWords: [],
    })
    addXP(Math.floor(score * 0.5))
    completeSession()
    setShowSaved(true)
    setTimeout(() => setShowSaved(false), 3000)
  }

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-extrabold" style={{ fontFamily: 'Syne, sans-serif' }}>Eye Contact Trainer 👁️</h1>
            <p style={{ color: 'var(--text-muted)' }}>MediaPipe Face Mesh tracks your iris position in real time.</p>
          </div>
          {isActive && (
            <div className="card px-5 py-3 text-center">
              <div className="text-2xl font-mono font-bold" style={{ color: 'var(--accent)' }}>{formatTime(sessionTime)}</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Session Time</div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            <div className="relative rounded-2xl overflow-hidden"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', aspectRatio: '16/9' }}>
              {!isActive ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <div className="text-6xl">👁️</div>
                  <p style={{ color: 'var(--text-muted)' }}>Camera starts when session begins</p>
                  <p className="text-xs text-center px-8" style={{ color: 'var(--text-muted)' }}>
                    MediaPipe loads on first use (~2MB, one-time download)
                  </p>
                </div>
              ) : (
                <>
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
                  <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ pointerEvents: 'none' }} />
                  <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-sm"
                    style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                    <span className="w-2 h-2 rounded-full animate-pulse"
                      style={{ background: eyeStats.isLookingAtCamera ? '#22c55e' : '#ef4444' }} />
                    {eyeStats.isLookingAtCamera ? 'Eye Contact ✓' : 'Look at camera'}
                  </div>
                  {!mediaReady && (
                    <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(10,11,20,0.8)' }}>
                      <div className="text-center">
                        <div className="text-3xl mb-2">⚙️</div>
                        <p style={{ color: 'var(--text-muted)' }}>Loading MediaPipe...</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
            <div className="mt-4">
              {!isActive ? (
                <button className="btn-primary w-full py-4 text-lg" onClick={startSession}>Start Eye Contact Session 👁️</button>
              ) : (
                <button className="btn-ghost w-full py-4 text-lg" style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={endSession}>End Session ■</button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="card p-5 flex flex-col items-center gap-3">
              <ScoreRing score={isActive ? eyeStats.currentScore : 0} />
              <div className="text-center">
                <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>Session Average</div>
                <div className="text-2xl font-extrabold" style={{ color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
                  {isActive ? eyeStats.sessionAverage : '--'}%
                </div>
              </div>
            </div>

            <div className="card p-4 flex-1">
              <h3 className="font-bold mb-3 text-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Live Coaching</h3>
              <AnimatePresence mode="wait">
                <motion.p key={eyeStats.currentScore} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {isActive ? getTip(eyeStats.currentScore, eyeStats.isLookingAtCamera)
                    : 'Start a session to get live coaching on your eye contact.'}
                </motion.p>
              </AnimatePresence>
            </div>

            <div className="card p-4">
              <h3 className="font-bold mb-3 text-sm" style={{ fontFamily: 'Syne, sans-serif' }}>Score Guide</h3>
              {[
                { range: '85-100%', label: 'Professional', color: '#22c55e' },
                { range: '70-84%',  label: 'Confident',    color: '#6272f1' },
                { range: '50-69%',  label: 'Improving',    color: '#f97316' },
                { range: '0-49%',   label: 'Needs Work',   color: '#ef4444' },
              ].map(g => (
                <div key={g.range} className="flex justify-between text-xs py-1.5" style={{ borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: g.color }}>{g.label}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{g.range}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showSaved && (
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl font-semibold text-white flex items-center gap-3"
            style={{ background: 'var(--green)', zIndex: 999 }}>
            ✅ Session saved to history!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
