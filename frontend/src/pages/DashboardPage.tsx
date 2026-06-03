import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUserStore } from '@/stores/userStore'
import { getAllSessions, deleteSession, type SessionRecord } from '@/stores/sessionStore'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts'

const skillData = [
  { skill: 'Eye Contact', value: 72 },
  { skill: 'Posture',     value: 65 },
  { skill: 'Voice',       value: 80 },
  { skill: 'Pace',        value: 58 },
  { skill: 'Clarity',     value: 74 },
  { skill: 'Confidence',  value: 61 },
]

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
    ' · ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function ScoreColor(score: number) {
  if (score >= 80) return 'var(--green)'
  if (score >= 60) return 'var(--orange)'
  return 'var(--red)'
}

// Expanded session detail card
function SessionDetail({ session, onClose, onDelete }: {
  session: SessionRecord
  onClose: () => void
  onDelete: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 20 }}
        className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-2xl font-extrabold" style={{ fontFamily: 'Syne, sans-serif' }}>
              {session.scenario}
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              {formatDate(session.date)} · {formatDuration(session.duration)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-4xl font-extrabold" style={{ color: ScoreColor(session.overallScore), fontFamily: 'Syne, sans-serif' }}>
              {session.overallScore}%
            </div>
            <button onClick={onClose} className="text-2xl" style={{ color: 'var(--text-muted)' }}>✕</button>
          </div>
        </div>

        {/* Thumbnail + Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {session.thumbnail ? (
            <img src={session.thumbnail} alt="Session snapshot" className="rounded-xl w-full" />
          ) : (
            <div className="rounded-xl flex items-center justify-center text-4xl"
              style={{ background: 'var(--bg-elevated)', aspectRatio: '16/9' }}>📷</div>
          )}
          <div className="flex flex-col gap-2">
            {[
              { label: 'Confidence',  value: session.stats.confidence, color: 'var(--accent)' },
              { label: 'Eye Contact', value: session.stats.eyeContact,  color: 'var(--green)'  },
              { label: 'Pace',        value: session.stats.pace,        color: 'var(--orange)' },
              { label: 'Volume',      value: session.stats.volume,      color: '#a78bfa'        },
            ].map(m => (
              <div key={m.label}>
                <div className="flex justify-between text-sm mb-1">
                  <span style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                  <span className="font-bold font-mono" style={{ color: m.color }}>{m.value}%</span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: 'var(--bg-elevated)' }}>
                  <div className="h-full rounded-full" style={{ width: `${m.value}%`, background: m.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Tips received */}
        {session.tips.length > 0 && (
          <div className="mb-6">
            <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>
              💡 AI Tips from this session
            </h3>
            <div className="flex flex-col gap-2">
              {session.tips.map((tip, i) => (
                <div key={i} className="p-3 rounded-xl text-sm" style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                  {tip}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delete button */}
        <button
          onClick={onDelete}
          className="btn-ghost w-full py-2 text-sm"
          style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
        >
          🗑️ Delete this session
        </button>
      </motion.div>
    </motion.div>
  )
}

export default function DashboardPage() {
  const { xp, streak, sessionsCompleted } = useUserStore()
  const [tab, setTab] = useState<'overview' | 'history'>('overview')
  const [sessions, setSessions] = useState<SessionRecord[]>([])
  const [selected, setSelected] = useState<SessionRecord | null>(null)

  useEffect(() => {
    getAllSessions().then(setSessions)
  }, [tab])

  const handleDelete = async (id: number) => {
    await deleteSession(id)
    setSessions(s => s.filter(x => x.id !== id))
    setSelected(null)
  }

  // Build weekly trend from real sessions
  const weeklyData = (() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const now = new Date()
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(now.getDate() - (6 - i))
      const dayLabel = days[d.getDay()]
      const daySessions = sessions.filter(s => new Date(s.date).toDateString() === d.toDateString())
      const avg = daySessions.length
        ? Math.round(daySessions.reduce((a, b) => a + b.overallScore, 0) / daySessions.length)
        : null
      return { day: dayLabel, score: avg }
    })
  })()

  const stats = [
    { label: 'Total XP',   value: xp,               icon: '⚡' },
    { label: 'Day Streak', value: `${streak} days`,  icon: '🔥' },
    { label: 'Sessions',   value: sessionsCompleted, icon: '🎤' },
    { label: 'Best Score', value: sessions.length ? `${Math.max(...sessions.map(s => s.overallScore))}%` : '--', icon: '🏅' },
  ]

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
          Your Progress 📊
        </h1>
        <p className="mb-6" style={{ color: 'var(--text-muted)' }}>
          Track your speaking journey — every session counts.
        </p>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-8">
          {(['overview', 'history'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className="px-5 py-2 rounded-xl font-semibold text-sm transition-all capitalize"
              style={{
                background: tab === t ? 'var(--accent)' : 'var(--bg-elevated)',
                color: tab === t ? '#fff' : 'var(--text-muted)',
                fontFamily: 'Syne, sans-serif',
              }}>
              {t === 'history' ? `📋 History (${sessions.length})` : '📊 Overview'}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            {/* Stats row */}
            <div className="grid grid-cols-4 gap-4 mb-8">
              {stats.map(s => (
                <div key={s.label} className="card p-5 text-center">
                  <div className="text-3xl mb-2">{s.icon}</div>
                  <div className="text-2xl font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>{s.value}</div>
                  <div className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-2 gap-6">
              <div className="card p-6">
                <h2 className="text-lg font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Skill Radar</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <RadarChart data={skillData}>
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                    <Radar dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.25} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="card p-6">
                <h2 className="text-lg font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Weekly Trend</h2>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={weeklyData}>
                    <XAxis dataKey="day" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8 }}
                      labelStyle={{ color: 'var(--text-muted)' }}
                      itemStyle={{ color: 'var(--accent)' }}
                    />
                    <Line type="monotone" dataKey="score" stroke="var(--accent)" strokeWidth={2}
                      dot={{ fill: 'var(--accent)', r: 4 }} connectNulls={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {tab === 'history' && (
          <div>
            {sessions.length === 0 ? (
              <div className="card p-12 text-center">
                <div className="text-5xl mb-4">🎤</div>
                <h3 className="text-xl font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>No sessions yet</h3>
                <p style={{ color: 'var(--text-muted)' }}>Complete a Speech Practice session to see your history here.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {sessions.map((s, i) => (
                  <motion.div key={s.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="card p-4 flex items-center gap-4 cursor-pointer hover:border-opacity-40 transition-all"
                    style={{ borderColor: 'var(--border)' }}
                    onClick={() => setSelected(s)}
                  >
                    {/* Thumbnail */}
                    {s.thumbnail ? (
                      <img src={s.thumbnail} alt="snapshot" className="rounded-lg w-24 h-14 object-cover flex-shrink-0" />
                    ) : (
                      <div className="rounded-lg w-24 h-14 flex items-center justify-center flex-shrink-0 text-2xl"
                        style={{ background: 'var(--bg-elevated)' }}>📷</div>
                    )}

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>{s.scenario}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full"
                          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                          {formatDuration(s.duration)}
                        </span>
                      </div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(s.date)}</p>
                      <div className="flex gap-3 mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                        <span>👁️ {s.stats.eyeContact}%</span>
                        <span>💪 {s.stats.confidence}%</span>
                        <span>⏱️ {s.stats.pace}%</span>
                        <span>🔊 {s.stats.volume}%</span>
                        {s.tips.length > 0 && <span>💡 {s.tips.length} tips</span>}
                      </div>
                    </div>

                    {/* Score */}
                    <div className="text-3xl font-extrabold flex-shrink-0"
                      style={{ color: ScoreColor(s.overallScore), fontFamily: 'Syne, sans-serif' }}>
                      {s.overallScore}%
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Session detail modal */}
      <AnimatePresence>
        {selected && (
          <SessionDetail
            session={selected}
            onClose={() => setSelected(null)}
            onDelete={() => selected.id !== undefined && handleDelete(selected.id)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
