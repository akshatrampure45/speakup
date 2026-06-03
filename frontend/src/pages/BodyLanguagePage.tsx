import { useRef, useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useBodyAnalysis } from '@/hooks/useBodyAnalysis'

function StatBar({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span>{icon} {label}</span>
        <span className="font-mono font-bold" style={{ color }}>{value}%</span>
      </div>
      <div className="h-2 rounded-full" style={{ background: 'var(--bg-elevated)' }}>
        <motion.div className="h-full rounded-full" style={{ background: color }}
          animate={{ width: `${value}%` }} transition={{ duration: 0.4 }} />
      </div>
    </div>
  )
}

export default function BodyLanguagePage() {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [isActive,    setIsActive]    = useState(false)
  const [mediaReady,  setMediaReady]  = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [error,       setError]       = useState('')
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const bodyStats = useBodyAnalysis(
    isActive && mediaReady,
    mediaReady ? videoRef.current : null,
    mediaReady ? canvasRef.current : null,
  )

  useEffect(() => {
    if (isActive) timerRef.current = setInterval(() => setSessionTime(t => t + 1), 1000)
    else if (timerRef.current) clearInterval(timerRef.current)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isActive])

  const startSession = useCallback(async () => {
    setError('')
    try {
      if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await new Promise<void>((resolve) => {
          const vid = videoRef.current!
          if (vid.readyState >= 2) resolve()
          else vid.addEventListener('canplay', () => resolve(), { once: true })
        })
        await videoRef.current.play().catch(() => {})
        setMediaReady(true)
      }
      setSessionTime(0)
      setIsActive(true)
    } catch (err: any) {
      if (err.name === 'NotAllowedError') setError('Camera permission denied. Please allow camera access.')
      else if (err.name === 'NotReadableError') setError('Camera is being used by another app. Close it and try again.')
      else setError('Could not start camera. Please try again.')
    }
  }, [])

  const endSession = () => {
    setIsActive(false); setMediaReady(false)
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    if (videoRef.current) videoRef.current.srcObject = null
    if (canvasRef.current) canvasRef.current.getContext('2d')?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
  }

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  const scoreColor = bodyStats.overallScore >= 70 ? '#22c55e' : bodyStats.overallScore >= 45 ? '#f97316' : '#ef4444'

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-extrabold" style={{ fontFamily: 'Syne, sans-serif' }}>Body Language 🧍</h1>
            <p style={{ color: 'var(--text-muted)' }}>Real-time posture, movement and presence analysis.</p>
          </div>
          {isActive && (
            <div className="card px-5 py-3 text-center">
              <div className="text-2xl font-mono font-bold" style={{ color: 'var(--accent)' }}>{formatTime(sessionTime)}</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Session Time</div>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 p-4 rounded-xl text-sm" style={{ background: '#ef444422', border: '1px solid #ef4444', color: '#ef4444' }}>
            ⚠️ {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            <div className="relative rounded-2xl overflow-hidden"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', aspectRatio: '16/9' }}>
              <video ref={videoRef} autoPlay playsInline muted
                className="w-full h-full object-cover scale-x-[-1]"
                style={{ display: isActive ? 'block' : 'none' }} />
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full"
                style={{ pointerEvents: 'none', display: isActive ? 'block' : 'none' }} />
              {!isActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                  <div className="text-6xl">🧍</div>
                  <p style={{ color: 'var(--text-muted)' }}>Camera starts when session begins</p>
                  <p className="text-xs text-center px-8" style={{ color: 'var(--text-muted)' }}>
                    Make sure your upper body is visible — sit or stand back from camera
                  </p>
                </div>
              )}
              {isActive && (
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-sm"
                  style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                  <span className="w-2 h-2 rounded-full animate-pulse"
                    style={{ background: bodyStats.faceDetected ? '#22c55e' : '#ef4444' }} />
                  {bodyStats.faceDetected ? 'Detected ✓' : 'Move back from camera'}
                </div>
              )}
            </div>
            <div className="mt-4">
              {!isActive
                ? <button className="btn-primary w-full py-4 text-lg" onClick={startSession}>Start Body Analysis 🧍</button>
                : <button className="btn-ghost w-full py-4 text-lg"
                    style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={endSession}>End Session ■</button>
              }
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="card p-5 text-center">
              <div className="text-5xl font-extrabold mb-1"
                style={{ color: isActive ? scoreColor : 'var(--text-muted)', fontFamily: 'Syne, sans-serif' }}>
                {isActive ? bodyStats.overallScore : '--'}
              </div>
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Overall Body Score</div>
            </div>

            <div className="card p-5 flex flex-col gap-3">
              <StatBar label="Posture"  value={isActive ? bodyStats.postureScore  : 0} color="var(--accent)"  icon="🪑" />
              <StatBar label="Movement" value={isActive ? bodyStats.movementScore : 0} color="var(--orange)"  icon="🤸" />
              <StatBar label="Presence" value={isActive ? bodyStats.presenceScore : 0} color="var(--green)"   icon="📐" />
            </div>

            <div className="card p-4 flex-1">
              <h3 className="font-bold mb-3 text-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Live Feedback
              </h3>
              <AnimatePresence mode="wait">
                {isActive && bodyStats.feedback.length > 0 ? (
                  <motion.div key="tips" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-2">
                    {bodyStats.feedback.map((tip, i) => (
                      <motion.p key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="text-xs leading-relaxed p-2 rounded-lg"
                        style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                        {tip}
                      </motion.p>
                    ))}
                  </motion.div>
                ) : (
                  <motion.p key="idle" className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    {isActive ? 'Analyzing...' : 'Start session to get live body language feedback.'}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
