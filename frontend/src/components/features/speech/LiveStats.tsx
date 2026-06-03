import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

interface StatValues {
  confidence: number
  eyeContact: number
  pace: number
  volume: number
}

interface Props {
  isActive: boolean
  onStatsUpdate?: (stats: StatValues) => void
}

export default function LiveStats({ isActive, onStatsUpdate }: Props) {
  const [stats, setStats] = useState<StatValues>({
    confidence: 0,
    eyeContact: 0,
    pace: 0,
    volume: 0,
  })

  // Simulate live fluctuating stats — will be replaced with real MediaPipe data
  useEffect(() => {
    if (!isActive) {
      setStats({ confidence: 0, eyeContact: 0, pace: 0, volume: 0 })
      return
    }

    const base = { confidence: 72, eyeContact: 85, pace: 60, volume: 78 }

    const interval = setInterval(() => {
      const updated = {
        confidence: Math.min(100, Math.max(20, base.confidence + Math.floor((Math.random() - 0.5) * 14))),
        eyeContact: Math.min(100, Math.max(20, base.eyeContact + Math.floor((Math.random() - 0.5) * 10))),
        pace:       Math.min(100, Math.max(20, base.pace       + Math.floor((Math.random() - 0.5) * 12))),
        volume:     Math.min(100, Math.max(20, base.volume     + Math.floor((Math.random() - 0.5) * 10))),
      }
      setStats(updated)
      onStatsUpdate?.(updated)
    }, 2000)

    return () => clearInterval(interval)
  }, [isActive, onStatsUpdate])

  const metrics = [
    { label: 'Confidence',  value: stats.confidence, color: 'var(--accent)', icon: '💪' },
    { label: 'Eye Contact', value: stats.eyeContact,  color: 'var(--green)',  icon: '👁️'  },
    { label: 'Pace',        value: stats.pace,        color: 'var(--orange)', icon: '⏱️'  },
    { label: 'Volume',      value: stats.volume,      color: '#a78bfa',       icon: '🔊'  },
  ]

  return (
    <div className="card p-4">
      <h3 className="font-bold mb-4 text-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
        Live Stats
      </h3>
      <div className="flex flex-col gap-3">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex justify-between text-sm mb-1">
              <span>{m.icon} {m.label}</span>
              <span className="font-mono font-bold" style={{ color: m.color }}>
                {isActive ? m.value : '--'}%
              </span>
            </div>
            <div className="h-1.5 rounded-full" style={{ background: 'var(--bg-elevated)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: m.color }}
                animate={{ width: isActive ? `${m.value}%` : '0%' }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export type { StatValues }
