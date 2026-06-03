import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Props {
  isActive: boolean
  onTipReceived?: (tip: string) => void
}

const placeholderTips = [
  "Try to maintain eye contact with the camera — it builds trust with your audience.",
  "Slow down slightly — you're speaking a bit fast. Aim for 130-150 words per minute.",
  "Great posture! Keep your shoulders back and relaxed.",
  "Watch out for filler words like 'um' and 'uh' — pause instead.",
  "Your voice projection is strong. Try varying your pitch for more engagement.",
  "Take a breath before your next point — pausing actually adds power to your speech.",
  "You're doing great! Your confidence is coming through clearly.",
]

export default function AIFeedback({ isActive, onTipReceived }: Props) {
  const [tip, setTip] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isActive) { setTip(''); return }

    const show = () => {
      setLoading(true)
      setTimeout(() => {
        const newTip = placeholderTips[Math.floor(Math.random() * placeholderTips.length)]
        setTip(newTip)
        setLoading(false)
        onTipReceived?.(newTip)
      }, 1200)
    }

    show()
    const interval = setInterval(show, 15000)
    return () => clearInterval(interval)
  }, [isActive, onTipReceived])

  return (
    <div className="card p-4 flex-1">
      <h3 className="font-bold mb-3 text-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
        AI Coach 🤖
      </h3>
      <AnimatePresence mode="wait">
        {!isActive ? (
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Start your session to receive live AI coaching feedback.
          </p>
        ) : loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex gap-1.5 items-center">
            {[0, 1, 2].map(i => (
              <motion.div key={i} className="w-2 h-2 rounded-full"
                style={{ background: 'var(--accent)' }}
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity }} />
            ))}
            <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>Analyzing...</span>
          </motion.div>
        ) : tip ? (
          <motion.p key={tip} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }} className="text-sm leading-relaxed"
            style={{ color: 'var(--text-primary)' }}>
            💡 {tip}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
