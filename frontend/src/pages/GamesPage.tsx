import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

const games = [
  {
    to:    '/games/filler-word-hunt',
    icon:  '🎤',
    title: 'Filler Word Hunt',
    desc:  'Speak without saying um/uh — buzzer goes off when detected!',
    skill: 'Clean Speech',
    color: '#f59e0b',
    ready: true,
  },
  {
    to:    '/games/sixty-second-pitch',
    icon:  '⏱️',
    title: '60-Second Pitch',
    desc:  'Deliver a topic in exactly 60 seconds — score based on timing and pace.',
    skill: 'All Skills',
    color: '#ef4444',
    ready: true,
  },
  {
    to:    '/games/breathing-rhythm',
    icon:  '🌬️',
    title: 'Breathing Rhythm',
    desc:  'Follow the animated breathing guide — build calm before speaking.',
    skill: 'Stress & Calm',
    color: '#06b6d4',
    ready: true,
  },
  {
    to:    '#',
    icon:  '👁️',
    title: 'Eye Lock Challenge',
    desc:  'Keep gaze on target zones for increasing durations.',
    skill: 'Eye Contact',
    color: '#6272f1',
    ready: false,
  },
  {
    to:    '#',
    icon:  '🎵',
    title: 'Pitch Matching',
    desc:  'Hit target pitch notes with your voice.',
    skill: 'Pitch Control',
    color: '#f97316',
    ready: false,
  },
  {
    to:    '#',
    icon:  '🎭',
    title: 'Expression Mirror',
    desc:  'Match facial expressions shown on screen.',
    skill: 'Expressions',
    color: '#a78bfa',
    ready: false,
  },
  {
    to:    '#',
    icon:  '🗣️',
    title: 'Tongue Twister Sprint',
    desc:  'Beat the clock on classic tongue twisters.',
    skill: 'Articulation',
    color: '#22c55e',
    ready: false,
  },
]

export default function GamesPage() {
  const navigate = useNavigate()

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
          Games & Exercises 🎮
        </h1>
        <p className="mb-8" style={{ color: 'var(--text-muted)' }}>
          Build speaking skills through fun, interactive challenges.
        </p>

        <div className="grid grid-cols-2 gap-4">
          {games.map((g, i) => (
            <motion.div key={g.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}>
              <div
                className="card p-5 transition-all duration-200"
                style={{
                  cursor: g.ready ? 'pointer' : 'default',
                  opacity: g.ready ? 1 : 0.5,
                  borderColor: 'var(--border)',
                }}
                onClick={() => g.ready && navigate(g.to)}
              >
                <div className="flex items-start gap-4">
                  <div className="text-4xl">{g.icon}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>
                        {g.title}
                      </h3>
                      {g.ready
                        ? <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ background: '#22c55e22', color: '#22c55e' }}>PLAYABLE</span>
                        : <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>SOON</span>
                      }
                    </div>
                    <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>{g.desc}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs px-2 py-1 rounded-full font-medium"
                        style={{ background: g.color + '22', color: g.color }}>
                        {g.skill}
                      </span>
                      {g.ready && (
                        <span className="text-xs font-bold" style={{ color: g.color }}>Play →</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
