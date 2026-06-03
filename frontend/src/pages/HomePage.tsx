import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

const features = [
  { to: '/speech',    icon: '🎤', title: 'Speech Practice',     desc: 'Live AI feedback on delivery & clarity'   },
  { to: '/body',      icon: '🧍', title: 'Body Language',       desc: 'MediaPipe pose & gesture tracking'        },
  { to: '/posture',   icon: '🪑', title: 'Posture Coach',       desc: 'Live posture scoring with skeleton overlay'},
  { to: '/voice',     icon: '🎵', title: 'Voice Analyzer',      desc: 'Pitch, pace, volume in real-time'         },
  { to: '/eyes',      icon: '👁️', title: 'Eye Contact',         desc: 'Face mesh eye contact % per session'      },
  { to: '/games',     icon: '🎮', title: 'Games & Exercises',   desc: '7 fun games to build speaking skills'     },
  { to: '/scenarios', icon: '🎭', title: 'Scenario Library',    desc: 'Job interviews, TED talks, pitches'       },
  { to: '/breathing', icon: '🌬️', title: 'Breathing Coach',     desc: 'Pre-speech calm-down exercises'           },
  { to: '/dashboard', icon: '📊', title: 'Progress Dashboard',  desc: 'XP, streaks, radar charts'                },
]

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-16 text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm mb-6"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Free · Browser-based · No login required
        </div>

        <h1 className="text-6xl font-extrabold mb-4 leading-tight"
          style={{ fontFamily: 'Syne, sans-serif' }}>
          Speak with{' '}
          <span style={{ color: 'var(--accent)', textShadow: '0 0 30px var(--accent-glow)' }}>
            Confidence
          </span>
        </h1>
        <p className="text-xl max-w-2xl mx-auto mb-8" style={{ color: 'var(--text-muted)' }}>
          Real-time AI coaching for your body language, voice, eye contact, and delivery.
          No expensive apps. No subscriptions. Just open and start improving.
        </p>

        <div className="flex gap-4 justify-center">
          <Link to="/speech" className="btn-primary text-lg px-8 py-4">
            Start Speaking 🎤
          </Link>
          <Link to="/dashboard" className="btn-ghost text-lg px-8 py-4">
            View Progress
          </Link>
        </div>
      </motion.div>

      {/* Feature grid */}
      <div className="grid grid-cols-3 gap-4">
        {features.map((f, i) => (
          <motion.div
            key={f.to}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
          >
            <Link
              to={f.to}
              className="card p-5 flex flex-col gap-3 group hover:border-opacity-30 transition-all duration-200 block"
              style={{ borderColor: 'var(--border)' }}
            >
              <span className="text-3xl">{f.icon}</span>
              <div>
                <h3 className="font-bold text-white mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {f.title}
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{f.desc}</p>
              </div>
              <span className="text-xs mt-auto" style={{ color: 'var(--accent)' }}>
                Open →
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
