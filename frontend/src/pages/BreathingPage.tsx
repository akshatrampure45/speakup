import { motion, useAnimation } from 'framer-motion'
import { useState, useEffect, useRef } from 'react'

const phases = [
  { label: 'Inhale',  duration: 4, scale: 1.4 },
  { label: 'Hold',    duration: 4, scale: 1.4 },
  { label: 'Exhale',  duration: 6, scale: 1.0 },
  { label: 'Hold',    duration: 2, scale: 1.0 },
]

export default function BreathingPage() {
  const [isActive, setIsActive] = useState(false)
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [countdown, setCountdown] = useState(phases[0].duration)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!isActive) { if (timerRef.current) clearInterval(timerRef.current); return }
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) {
          setPhaseIdx(p => (p + 1) % phases.length)
          const next = (phaseIdx + 1) % phases.length
          return phases[next].duration
        }
        return c - 1
      })
    }, 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isActive, phaseIdx])

  const current = phases[phaseIdx]

  return (
    <div className="max-w-2xl mx-auto text-center">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>Breathing Coach 🌬️</h1>
        <p className="mb-12" style={{ color: 'var(--text-muted)' }}>Calm your nerves before speaking with guided breathing.</p>

        {/* Breathing circle */}
        <div className="flex items-center justify-center mb-12">
          <div className="relative flex items-center justify-center">
            {/* Outer glow ring */}
            <motion.div
              className="absolute rounded-full"
              style={{ background: 'var(--accent-glow)', filter: 'blur(20px)' }}
              animate={{ width: isActive ? 220 : 160, height: isActive ? 220 : 160 }}
              transition={{ duration: current.duration, ease: 'easeInOut' }}
            />
            {/* Main circle */}
            <motion.div
              className="relative flex flex-col items-center justify-center rounded-full"
              style={{ background: 'var(--bg-elevated)', border: '2px solid var(--accent)' }}
              animate={{ width: isActive ? current.scale * 150 : 150, height: isActive ? current.scale * 150 : 150 }}
              transition={{ duration: current.duration, ease: 'easeInOut' }}
            >
              <span className="text-3xl font-extrabold" style={{ color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
                {isActive ? countdown : ''}
              </span>
              <span className="text-sm font-medium" style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {isActive ? current.label : 'Ready'}
              </span>
            </motion.div>
          </div>
        </div>

        <button
          className={isActive ? 'btn-ghost px-12 py-4 text-lg' : 'btn-primary px-12 py-4 text-lg'}
          onClick={() => { setIsActive(v => !v); setPhaseIdx(0); setCountdown(phases[0].duration) }}
        >
          {isActive ? 'Stop Exercise' : 'Begin Breathing Exercise 🌬️'}
        </button>

        <div className="mt-10 card p-5 text-left">
          <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>4-4-6-2 Box Breathing</h3>
          <div className="grid grid-cols-4 gap-3">
            {phases.map(p => (
              <div key={p.label + p.duration} className="text-center">
                <div className="text-2xl font-bold mb-1" style={{ color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
                  {p.duration}s
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{p.label}</div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
