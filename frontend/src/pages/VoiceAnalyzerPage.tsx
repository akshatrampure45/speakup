import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useVoiceAnalysis } from '@/hooks/useVoiceAnalysis'
import { saveSession } from '@/stores/sessionStore'
import { useUserStore } from '@/stores/userStore'

function Waveform({ history }: { history: number[] }) {
  const w = 600, h = 80
  const midY = h / 2
  const step = w / history.length
  const points = history.map((v, i) => {
    const x = i * step
    const amp = (v / 100) * (h / 2 - 4)
    return `${x},${midY - amp} `
  }).join('') + history.slice().reverse().map((v, i) => {
    const x = w - i * step
    const amp = (v / 100) * (h / 2 - 4)
    return `${x},${midY + amp} `
  }).join('')

  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <defs>
        <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#6272f1" stopOpacity="0.3" />
          <stop offset="50%" stopColor="#6272f1" stopOpacity="1" />
          <stop offset="100%" stopColor="#6272f1" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <line x1="0" y1={midY} x2={w} y2={midY} stroke="var(--border)" strokeWidth="1" />
      <polygon points={points} fill="url(#waveGrad)" opacity="0.6" />
    </svg>
  )
}

function getVoiceTips(stats: { volume: number; pitchScore: number; paceScore: number; pace: number }): string[] {
  const tips: string[] = []
  if (stats.volume < 30)       tips.push("🔊 Speak louder — project your voice confidently to the back of the room")
  else if (stats.volume > 85)  tips.push("🔉 You're speaking very loudly — try to modulate your volume")
  else                         tips.push("✅ Great volume! Your voice projection is clear and confident")

  if (stats.pitchScore < 30)   tips.push("🎵 Try varying your pitch more — monotone speech loses audience attention quickly")
  else if (stats.pitchScore < 60) tips.push("🎶 Good pitch variation! Try emphasizing key words with higher pitch")
  else                         tips.push("⭐ Excellent pitch variation — your voice is engaging and dynamic")

  if (stats.pace < 80)         tips.push("⏩ You're speaking too slowly — pick up the pace a little to keep energy up")
  else if (stats.pace > 170)   tips.push("⏸️ Slow down! You're speaking too fast — aim for 130-150 words per minute")
  else                         tips.push("✅ Perfect pace! You're in the ideal 130-150 WPM range")

  return tips
}

export default function VoiceAnalyzerPage() {
  const [isActive,    setIsActive]    = useState(false)
  const [sessionTime, setSessionTime] = useState(0)
  const [showSaved,   setShowSaved]   = useState(false)
  const [sessionTips, setSessionTips] = useState<string[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const { addXP, completeSession } = useUserStore()

  const voiceStats = useVoiceAnalysis(isActive)

  const startSession = () => {
    setSessionTime(0)
    setSessionTips([])
    setIsActive(true)
    timerRef.current = setInterval(() => setSessionTime(t => t + 1), 1000)
  }

  const endSession = async () => {
    setIsActive(false)
    if (timerRef.current) clearInterval(timerRef.current)
    if (sessionTime < 5) return

    const tips = getVoiceTips(voiceStats)
    setSessionTips(tips)

    const overallScore = Math.round((voiceStats.volume + voiceStats.pitchScore + voiceStats.paceScore) / 3)

    await saveSession({
      date:         new Date().toISOString(),
      duration:     sessionTime,
      scenario:     'Voice Analysis',
      thumbnail:    '',
      overallScore,
      stats: {
        eyeContact: 0,
        confidence: overallScore,
        pace:       voiceStats.paceScore,
        volume:     voiceStats.volume,
      },
      timeline:    [],
      tips,
      fillerWords: [],
    })

    addXP(Math.floor(overallScore * 0.5))
    completeSession()
    setShowSaved(true)
    setTimeout(() => setShowSaved(false), 3000)
  }

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const metrics = [
    { label: 'Volume',        value: voiceStats.volume,     score: voiceStats.volume,     icon: '🔊', unit: '%',   color: '#a78bfa' },
    { label: 'Pitch Variety', value: voiceStats.pitchScore, score: voiceStats.pitchScore, icon: '🎵', unit: '%',   color: 'var(--accent)' },
    { label: 'Pace Score',    value: voiceStats.paceScore,  score: voiceStats.paceScore,  icon: '⏱️', unit: '%',   color: 'var(--orange)' },
    { label: 'Pace (WPM)',    value: voiceStats.pace,       score: Math.min(100, voiceStats.pace), icon: '💬', unit: ' wpm', color: 'var(--green)' },
  ]

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-extrabold" style={{ fontFamily: 'Syne, sans-serif' }}>
              Voice Analyzer 🎵
            </h1>
            <p style={{ color: 'var(--text-muted)' }}>
              Real-time pitch, volume and pace using your microphone.
            </p>
          </div>
          {isActive && (
            <div className="card px-5 py-3 text-center">
              <div className="text-2xl font-mono font-bold" style={{ color: 'var(--accent)' }}>
                {formatTime(sessionTime)}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Session Time</div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Left — waveform + metrics */}
          <div className="col-span-2 flex flex-col gap-4">
            {/* Waveform */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>Live Waveform</h3>
                <div className="flex items-center gap-2 text-sm">
                  <span className="w-2 h-2 rounded-full"
                    style={{ background: voiceStats.isSpeaking ? 'var(--green)' : 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-muted)' }}>
                    {voiceStats.isSpeaking ? 'Speaking' : 'Silence'}
                  </span>
                </div>
              </div>
              <div className="rounded-xl overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
                {isActive
                  ? <Waveform history={voiceStats.volumeHistory} />
                  : <div className="h-20 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
                      Start session to see live waveform
                    </div>
                }
              </div>
            </div>

            {/* Metric bars */}
            <div className="card p-5">
              <h3 className="font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Live Metrics</h3>
              <div className="grid grid-cols-2 gap-4">
                {metrics.map(m => (
                  <div key={m.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{m.icon} {m.label}</span>
                      <span className="font-mono font-bold" style={{ color: m.color }}>
                        {isActive ? `${m.value}${m.unit}` : '--'}
                      </span>
                    </div>
                    <div className="h-2 rounded-full" style={{ background: 'var(--bg-elevated)' }}>
                      <motion.div className="h-full rounded-full" style={{ background: m.color }}
                        animate={{ width: isActive ? `${Math.min(100, m.score)}%` : '0%' }}
                        transition={{ duration: 0.3 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pitch display */}
            {isActive && voiceStats.pitch > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card p-4 flex items-center gap-4">
                <div className="text-3xl">🎵</div>
                <div>
                  <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Current Pitch</div>
                  <div className="text-2xl font-bold" style={{ color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
                    {voiceStats.pitch} Hz
                  </div>
                </div>
                <div className="ml-auto text-sm" style={{ color: 'var(--text-muted)' }}>
                  {voiceStats.pitch < 150 ? '🔵 Low' : voiceStats.pitch < 250 ? '🟢 Normal' : '🔴 High'}
                </div>
              </motion.div>
            )}

            {/* Buttons */}
            <div>
              {!isActive ? (
                <button className="btn-primary w-full py-4 text-lg" onClick={startSession}>
                  Start Voice Analysis 🎙️
                </button>
              ) : (
                <button className="btn-ghost w-full py-4 text-lg"
                  style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                  onClick={endSession}>
                  End Session ■
                </button>
              )}
            </div>
          </div>

          {/* Right — tips */}
          <div className="flex flex-col gap-4">
            <div className="card p-5 flex-1">
              <h3 className="font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
                💡 {sessionTips.length > 0 ? 'Session Tips' : 'Live Tips'}
              </h3>
              <AnimatePresence mode="wait">
                {sessionTips.length > 0 ? (
                  <motion.div key="session-tips" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col gap-3">
                    {sessionTips.map((tip, i) => (
                      <div key={i} className="p-3 rounded-xl text-sm leading-relaxed"
                        style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                        {tip}
                      </div>
                    ))}
                  </motion.div>
                ) : isActive ? (
                  <motion.div key="live-tips" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="flex flex-col gap-3">
                    {getVoiceTips(voiceStats).map((tip, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="p-3 rounded-xl text-sm leading-relaxed"
                        style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                        {tip}
                      </motion.div>
                    ))}
                  </motion.div>
                ) : (
                  <motion.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Start a session and speak — you'll get live tips on your volume, pitch and pace.
                    Tips are saved when you end the session.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Guide */}
            <div className="card p-4">
              <h3 className="font-bold mb-3 text-sm" style={{ fontFamily: 'Syne, sans-serif' }}>Ideal Targets</h3>
              {[
                { label: 'Volume',  target: '50-80%',       icon: '🔊' },
                { label: 'Pace',    target: '130-150 WPM',  icon: '⏱️' },
                { label: 'Pitch',   target: '150-250 Hz',   icon: '🎵' },
              ].map(g => (
                <div key={g.label} className="flex justify-between text-xs py-2"
                  style={{ borderBottom: '1px solid var(--border)' }}>
                  <span>{g.icon} {g.label}</span>
                  <span style={{ color: 'var(--accent)' }}>{g.target}</span>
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
            ✅ Session + tips saved to history!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
