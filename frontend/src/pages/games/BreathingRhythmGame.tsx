import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

const PATTERNS = [
  { name: 'Box Breathing',     phases: [{label:'Inhale',duration:4},{label:'Hold',duration:4},{label:'Exhale',duration:4},{label:'Hold',duration:4}], rounds: 4, desc: 'Classic stress-relief technique used by Navy SEALs' },
  { name: '4-7-8 Breathing',   phases: [{label:'Inhale',duration:4},{label:'Hold',duration:7},{label:'Exhale',duration:8},{label:'',duration:0}],      rounds: 4, desc: 'Powerful technique to calm nerves instantly before speaking' },
  { name: 'Quick Calm',        phases: [{label:'Inhale',duration:3},{label:'Exhale',duration:6},{label:'',duration:0},{label:'',duration:0}],            rounds: 6, desc: 'Fast 2-minute routine — perfect right before going on stage' },
]

export default function BreathingRhythmGame() {
  const navigate = useNavigate()
  const [selectedPattern, setSelectedPattern] = useState(0)
  const [phase,     setPhase]     = useState<'intro' | 'playing' | 'result'>('intro')
  const [phaseIdx,  setPhaseIdx]  = useState(0)
  const [round,     setRound]     = useState(1)
  const [countdown, setCountdown] = useState(0)
  const [score,     setScore]     = useState(100)
  const [completed, setCompleted] = useState(false)

  const timerRef     = useRef<ReturnType<typeof setInterval> | null>(null)
  const phaseIdxRef  = useRef(0)
  const roundRef     = useRef(1)
  const patternRef   = useRef(PATTERNS[0])

  const startGame = () => {
    const pattern = PATTERNS[selectedPattern]
    patternRef.current = pattern
    phaseIdxRef.current = 0
    roundRef.current    = 1
    setPhaseIdx(0)
    setRound(1)
    setScore(100)
    setCompleted(false)

    // Skip empty phases
    const firstValid = pattern.phases.findIndex(p => p.duration > 0)
    setCountdown(pattern.phases[firstValid].duration)
    setPhase('playing')
    runPhase(firstValid, 1, pattern)
  }

  const runPhase = (pIdx: number, rnd: number, pattern: typeof PATTERNS[0]) => {
    if (timerRef.current) clearInterval(timerRef.current)

    const phases   = pattern.phases.filter(p => p.duration > 0)
    const realIdx  = pIdx % phases.length
    const duration = phases[realIdx].duration

    setPhaseIdx(realIdx)
    setCountdown(duration)

    let remaining = duration
    timerRef.current = setInterval(() => {
      remaining--
      setCountdown(remaining)

      if (remaining <= 0) {
        clearInterval(timerRef.current!)
        const nextIdx = (realIdx + 1) % phases.length
        let nextRound = rnd

        if (nextIdx === 0) {
          nextRound = rnd + 1
          roundRef.current = nextRound
          setRound(nextRound)

          if (nextRound > pattern.rounds) {
            setPhase('result')
            setCompleted(true)
            return
          }
        }

        runPhase(nextIdx, nextRound, pattern)
      }
    }, 1000)
  }

  const stopGame = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPhase('result')
    setCompleted(false)
    // Partial score based on rounds completed
    const pattern = patternRef.current
    setScore(Math.round((roundRef.current / pattern.rounds) * 100))
  }

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const pattern      = PATTERNS[selectedPattern]
  const validPhases  = pattern.phases.filter(p => p.duration > 0)
  const currentPhase = validPhases[phaseIdx] || validPhases[0]
  const isInhale     = currentPhase?.label === 'Inhale'
  const isExhale     = currentPhase?.label === 'Exhale'
  const circleScale  = isInhale ? 1.5 : isExhale ? 0.8 : 1.2
  const circleColor  = isInhale ? 'var(--accent)' : isExhale ? '#22c55e' : '#f97316'
  const totalRounds  = patternRef.current.rounds
  const finalScore   = completed ? 100 : score

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button onClick={() => navigate('/games')} className="mb-6 text-sm flex items-center gap-2"
          style={{ color: 'var(--text-muted)' }}>← Back to Games</button>

        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
          Breathing Rhythm 🌬️
        </h1>
        <p className="mb-8" style={{ color: 'var(--text-muted)' }}>
          Follow the breathing guide to calm your nerves before speaking.
        </p>

        {/* INTRO */}
        {phase === 'intro' && (
          <motion.div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              {PATTERNS.map((p, i) => (
                <div key={p.name}
                  className="card p-4 cursor-pointer transition-all"
                  style={{ borderColor: selectedPattern === i ? 'var(--accent)' : 'var(--border)' }}
                  onClick={() => setSelectedPattern(i)}>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                      style={{ borderColor: selectedPattern === i ? 'var(--accent)' : 'var(--text-muted)' }}>
                      {selectedPattern === i && (
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--accent)' }} />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm" style={{ fontFamily: 'Syne, sans-serif' }}>{p.name}</div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{p.desc}</div>
                      <div className="flex gap-2 mt-1">
                        {p.phases.filter(ph => ph.duration > 0).map(ph => (
                          <span key={ph.label} className="text-xs px-2 py-0.5 rounded-full"
                            style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                            {ph.label} {ph.duration}s
                          </span>
                        ))}
                        <span className="text-xs px-2 py-0.5 rounded-full"
                          style={{ background: 'var(--bg-elevated)', color: 'var(--accent)' }}>
                          {p.rounds} rounds
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn-primary py-4 text-lg" onClick={startGame}>
              Begin Breathing Exercise 🌬️
            </button>
          </motion.div>
        )}

        {/* PLAYING */}
        {phase === 'playing' && (
          <motion.div className="flex flex-col items-center gap-6">
            {/* Round indicator */}
            <div className="flex gap-2">
              {Array.from({ length: totalRounds }).map((_, i) => (
                <div key={i} className="w-3 h-3 rounded-full transition-all"
                  style={{ background: i < round - 1 ? '#22c55e' : i === round - 1 ? 'var(--accent)' : 'var(--bg-elevated)' }} />
              ))}
            </div>

            {/* Breathing circle */}
            <div className="relative flex items-center justify-center" style={{ width: 240, height: 240 }}>
              <motion.div
                className="absolute rounded-full"
                style={{ background: circleColor, opacity: 0.15, filter: 'blur(20px)' }}
                animate={{ width: circleScale * 180, height: circleScale * 180 }}
                transition={{ duration: currentPhase?.duration || 4, ease: 'easeInOut' }}
              />
              <motion.div
                className="relative flex flex-col items-center justify-center rounded-full"
                style={{ background: 'var(--bg-elevated)', border: `2px solid ${circleColor}` }}
                animate={{ width: circleScale * 160, height: circleScale * 160 }}
                transition={{ duration: currentPhase?.duration || 4, ease: 'easeInOut' }}
              >
                <span className="text-4xl font-extrabold" style={{ color: circleColor, fontFamily: 'Syne, sans-serif' }}>
                  {countdown}
                </span>
                <span className="text-sm font-medium mt-1" style={{ color: 'var(--text-primary)' }}>
                  {currentPhase?.label}
                </span>
              </motion.div>
            </div>

            <div className="text-center">
              <div className="font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>
                {patternRef.current.name}
              </div>
              <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                Round {round} of {totalRounds}
              </div>
            </div>

            <button className="btn-ghost px-8 py-3" onClick={stopGame}>Stop ■</button>
          </motion.div>
        )}

        {/* RESULT */}
        {phase === 'result' && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
            <div className="card p-8 text-center">
              <div className="text-6xl mb-3">{completed ? '🏆' : '💪'}</div>
              <div className="text-5xl font-extrabold mb-2"
                style={{ color: completed ? '#22c55e' : '#f97316', fontFamily: 'Syne, sans-serif' }}>
                {completed ? 'Complete!' : `${finalScore}%`}
              </div>
              <div className="text-xl font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>
                {completed ? 'Full exercise completed!' : `Completed ${round - 1} of ${totalRounds} rounds`}
              </div>
            </div>

            <div className="card p-5">
              <h3 className="font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>💡 How you feel</h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {completed
                  ? "Excellent! Your nervous system is now calmer. You should feel more relaxed and ready to speak confidently."
                  : "Even partial breathing exercises help. Try to complete the full session for maximum benefit before speaking."}
              </p>
            </div>

            <div className="flex gap-3">
              <button className="btn-primary flex-1 py-3" onClick={startGame}>Do It Again 🔄</button>
              <button className="btn-ghost flex-1 py-3" onClick={() => navigate('/games')}>Back to Games</button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
