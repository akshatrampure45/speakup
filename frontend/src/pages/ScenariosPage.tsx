import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

export const SCENARIOS = [
  {
    id:    'job-interview',
    icon:  '💼',
    title: 'Job Interview',
    desc:  'Practice answering common HR and technical interview questions',
    color: '#6272f1',
    focus: ['Confidence', 'Eye contact', 'Clear answers', 'Posture'],
    questions: [
      'Tell me about yourself and your background.',
      'What are your greatest strengths and weaknesses?',
      'Why do you want to work for this company?',
      'Where do you see yourself in 5 years?',
      'Describe a challenging situation and how you handled it.',
      'Why should we hire you over other candidates?',
      'What motivates you in your work?',
      'Tell me about a time you showed leadership.',
    ],
  },
  {
    id:    'ted-talk',
    icon:  '🎤',
    title: 'TED-style Talk',
    desc:  'Deliver powerful ideas with storytelling and stage presence',
    color: '#f97316',
    focus: ['Storytelling', 'Pitch variation', 'Audience engagement'],
    questions: [
      'Share one idea that could change the world — explain it in 2 minutes.',
      'Tell a personal story that taught you an important life lesson.',
      'What is the biggest problem in your field and how would you solve it?',
      'Describe your vision for the future of technology.',
      'What is one thing most people get wrong about your area of expertise?',
      'Share a moment that completely changed your perspective on life.',
    ],
  },
  {
    id:    'business-pitch',
    icon:  '📊',
    title: 'Business Pitch',
    desc:  'Pitch your idea to investors with clarity and persuasion',
    color: '#22c55e',
    focus: ['Clarity', 'Pace', 'Persuasion', 'Structure'],
    questions: [
      'Pitch your business idea in 60 seconds.',
      'What problem does your product solve and who is your target customer?',
      'What makes your solution unique compared to competitors?',
      'What is your revenue model and how will you make money?',
      'What traction have you achieved so far?',
      'How will you use the investment and what milestones will you achieve?',
    ],
  },
  {
    id:    'wedding-speech',
    icon:  '👰',
    title: 'Wedding Speech',
    desc:  'Deliver a heartfelt and memorable wedding toast',
    color: '#a78bfa',
    focus: ['Emotion', 'Warmth', 'Eye contact', 'Humor timing'],
    questions: [
      'How did you first meet the couple and what is your relationship with them?',
      'Share a funny or heartwarming story about the bride or groom.',
      'What qualities do you admire most about this couple together?',
      'Give your best piece of advice for a happy marriage.',
      'End with a heartfelt toast to the couple.',
    ],
  },
  {
    id:    'classroom-presentation',
    icon:  '🏫',
    title: 'Classroom Presentation',
    desc:  'Present your topic clearly and confidently to the class',
    color: '#06b6d4',
    focus: ['Posture', 'Voice projection', 'Filler words'],
    questions: [
      'Introduce your topic and explain why it is important.',
      'What are the 3 main points of your presentation?',
      'Explain a complex concept from your topic in simple terms.',
      'What research or evidence supports your argument?',
      'Conclude your presentation and invite questions.',
    ],
  },
  {
    id:    'difficult-conversation',
    icon:  '🆘',
    title: 'Difficult Conversations',
    desc:  'Handle tough conversations with composure and empathy',
    color: '#ef4444',
    focus: ['Tone control', 'Stress management', 'Calmness'],
    questions: [
      'Give constructive feedback to a colleague who is underperforming.',
      'Tell your manager you disagree with an important decision.',
      'Apologize sincerely for a mistake you made at work.',
      'Decline an unreasonable request from your boss professionally.',
      'Address a conflict between two team members as a mediator.',
    ],
  },
]

export default function ScenariosPage() {
  const navigate = useNavigate()

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
          Scenario Library 🎭
        </h1>
        <p className="mb-8" style={{ color: 'var(--text-muted)' }}>
          Practice real-world speaking situations with AI coaching and targeted feedback.
        </p>

        <div className="grid grid-cols-2 gap-4">
          {SCENARIOS.map((s, i) => (
            <motion.div key={s.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}>
              <div
                className="card p-5 cursor-pointer transition-all duration-200 hover:scale-[1.02]"
                style={{ borderColor: 'var(--border)' }}
                onClick={() => navigate(`/scenarios/${s.id}`)}
              >
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-3xl">{s.icon}</span>
                  <div>
                    <h3 className="font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>{s.title}</h3>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.desc}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {s.focus.map(f => (
                    <span key={f} className="text-xs px-2 py-1 rounded-full"
                      style={{ background: s.color + '22', color: s.color }}>{f}</span>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {s.questions.length} questions
                  </span>
                  <span className="text-xs font-bold" style={{ color: s.color }}>Start Practice →</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
