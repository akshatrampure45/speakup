import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate, useParams } from 'react-router-dom'
import { SCENARIOS } from '@/pages/ScenariosPage'
import { saveSession } from '@/stores/sessionStore'
import { useUserStore } from '@/stores/userStore'

const TIPS: Record<string, string[]> = {
  'job-interview': [
    'Use the STAR method — Situation, Task, Action, Result',
    'Maintain eye contact and sit up straight',
    'Speak confidently — avoid starting sentences with "um"',
    'Be specific — use numbers and examples',
    'Show enthusiasm for the role',
  ],
  'ted-talk': [
    'Start with a hook — a story, question, or surprising fact',
    'Speak slowly and pause for emphasis',
    'Use gestures to emphasize key points',
    'Make eye contact with different parts of the audience',
    'End with a memorable call to action',
  ],
  'business-pitch': [
    'Lead with the problem, not the solution',
    'Use simple language — avoid jargon',
    'Show passion and confidence in your idea',
    'Be concise — every word should add value',
    'Anticipate investor questions',
  ],
  'wedding-speech': [
    'Speak from the heart — authenticity wins',
    'Keep it under 3 minutes',
    'Practice the emotional parts — don\'t let nerves crack your voice',
    'Make eye contact with the couple',
    'End on a high note with a toast',
  ],
  'classroom-presentation': [
    'Project your voice to the back of the room',
    'Don\'t read from notes — speak naturally',
    'Pause after key points to let them sink in',
    'Use examples to explain complex ideas',
    'Engage the audience with questions',
  ],
  'difficult-conversation': [
    'Stay calm — control your tone and pace',
    'Listen as much as you speak',
    'Use "I" statements — not "you always"',
    'Focus on the issue, not the person',
    'Acknowledge the other person\'s perspective',
  ],
}

export default function ScenarioPracticePage() {
  const { id }     = useParams<{ id: string }>()
  const navigate   = useNavigate()
  const scenario   = SCENARIOS.find(s => s.id === id)

  const [phase,       setPhase]       = useState<'intro' | 'practice' | 'result'>('intro')
  const [qIndex,      setQIndex]      = useState(0)
  const [timeLeft,    setTimeLeft]    = useState(90)
  const [isRecording, setIsRecording] = useState(false)
  const [transcript,  setTranscript]  = useState('')
  const [allAnswers,  setAllAnswers]  = useState<string[]>([])
  const [currentTip,  setCurrentTip]  = useState('')
  const [scores,      setScores]      = useState<number[]>([])

  const videoRef      = useRef<HTMLVideoElement>(null)
  const streamRef     = useRef<MediaStream | null>(null)
  const timerRef      = useRef<ReturnType<typeof setInterval> | null>(null)
  const recognitionRef = useRef<any>(null)
  const transcriptRef  = useRef('')
  const { addXP, completeSession } = useUserStore()

  const tips = TIPS[id || ''] || []

  // Show rotating tips
  useEffect(() => {
    if (phase !== 'practice' || tips.length === 0) return
    setCurrentTip(tips[qIndex % tips.length])
  }, [qIndex, phase, tips])

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await new Promise<void>(resolve => {
          const v = videoRef.current!
          if (v.readyState >= 2) resolve()
          else v.addEventListener('canplay', () => resolve(), { once: true })
        })
        await videoRef.current.play().catch(() => {})
      }
    } catch { console.log('Camera optional for scenarios') }
  }, [])

  const startRecording = useCallback(() => {
    transcriptRef.current = ''
    setTranscript('')
    setIsRecording(true)
    setTimeLeft(90)

    // Start speech recognition
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SR) {
      const r = new SR()
      r.continuous     = true
      r.interimResults = true
      r.lang           = 'en-US'
      recognitionRef.current = r

      r.onresult = (e: any) => {
        let text = ''
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + ' '
        transcriptRef.current = text
        setTranscript(text)
      }
      r.onend = () => { if (timerRef.current) try { r.start() } catch {} }
      try { r.start() } catch {}
    }

    // Timer
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { stopRecording(); return 0 }
        return t - 1
      })
    }, 1000)
  }, [])

  const stopRecording = useCallback(() => {
    setIsRecording(false)
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (recognitionRef.current) { try { recognitionRef.current.stop() } catch {} }

    // Score based on answer length and content
    const words  = transcriptRef.current.trim().split(/\s+/).filter(Boolean).length
    const score  = Math.min(100, Math.max(30,
      words < 10  ? 30 :
      words < 30  ? 50 :
      words < 60  ? 70 :
      words < 100 ? 85 : 95
    ))
    setScores(prev => [...prev, score])
    setAllAnswers(prev => [...prev, transcriptRef.current])
  }, [])

  const startPractice = async () => {
    setPhase('practice')
    setQIndex(0)
    setAllAnswers([])
    setScores([])
    await startCamera()
  }

  const nextQuestion = () => {
    if (!scenario) return
    if (qIndex < scenario.questions.length - 1) {
      setQIndex(q => q + 1)
      setTranscript('')
      transcriptRef.current = ''
      setIsRecording(false)
    } else {
      finishSession()
    }
  }

  const finishSession = async () => {
    // Stop camera
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null }
    if (videoRef.current) videoRef.current.srcObject = null

    const avgScore = scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 70

    await saveSession({
      date:         new Date().toISOString(),
      duration:     allAnswers.length * 90,
      scenario:     scenario?.title || 'Scenario Practice',
      thumbnail:    '',
      overallScore: avgScore,
      stats:        { eyeContact: avgScore, confidence: avgScore, pace: avgScore, volume: avgScore },
      timeline:     [],
      tips:         tips,
      fillerWords:  [],
    })

    addXP(Math.floor(avgScore * 0.8))
    completeSession()
    setPhase('result')
  }

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (recognitionRef.current) { try { recognitionRef.current.stop() } catch {} }
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
  }, [])

  if (!scenario) return (
    <div className="text-center mt-20">
      <p style={{ color: 'var(--text-muted)' }}>Scenario not found.</p>
      <button className="btn-primary mt-4" onClick={() => navigate('/scenarios')}>Back to Scenarios</button>
    </div>
  )

  const avgScore   = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
  const scoreColor = avgScore >= 80 ? '#22c55e' : avgScore >= 60 ? '#f97316' : '#ef4444'

  return (
    <div className="max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button onClick={() => navigate('/scenarios')} className="mb-6 text-sm flex items-center gap-2"
          style={{ color: 'var(--text-muted)' }}>← Back to Scenarios</button>

        {/* INTRO */}
        {phase === 'intro' && (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">{scenario.icon}</div>
              <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
                {scenario.title}
              </h1>
              <p style={{ color: 'var(--text-muted)' }}>{scenario.desc}</p>
            </div>

            <div className="card p-6 mb-4">
              <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>What to focus on</h3>
              <div className="flex flex-wrap gap-2">
                {scenario.focus.map(f => (
                  <span key={f} className="px-3 py-1 rounded-full text-sm"
                    style={{ background: scenario.color + '22', color: scenario.color }}>{f}</span>
                ))}
              </div>
            </div>

            <div className="card p-6 mb-6">
              <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>How it works</h3>
              <ul className="text-sm flex flex-col gap-2" style={{ color: 'var(--text-muted)' }}>
                <li>🎯 You'll get {scenario.questions.length} questions one by one</li>
                <li>⏱️ 90 seconds to answer each question</li>
                <li>📷 Camera on so you can see yourself</li>
                <li>🎙️ Your answer is transcribed live</li>
                <li>💡 Coaching tips shown throughout</li>
              </ul>
            </div>

            <button className="btn-primary w-full py-4 text-lg" onClick={startPractice}>
              Start {scenario.title} Practice {scenario.icon}
            </button>
          </div>
        )}

        {/* PRACTICE */}
        {phase === 'practice' && (
          <div className="grid grid-cols-3 gap-6">
            {/* Camera */}
            <div className="col-span-2 flex flex-col gap-4">
              <div className="relative rounded-2xl overflow-hidden"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', aspectRatio: '16/9' }}>
                <video ref={videoRef} autoPlay playsInline muted
                  className="w-full h-full object-cover scale-x-[-1]" />

                {/* Question overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-4"
                  style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.8))' }}>
                  <div className="text-xs mb-1" style={{ color: 'rgba(255,255,255,0.6)' }}>
                    Question {qIndex + 1} of {scenario.questions.length}
                  </div>
                  <p className="text-white font-medium text-sm">
                    {scenario.questions[qIndex]}
                  </p>
                </div>

                {/* Timer badge */}
                <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full text-sm font-mono font-bold"
                  style={{
                    background: 'rgba(0,0,0,0.7)',
                    color: timeLeft <= 15 ? '#ef4444' : '#fff',
                  }}>
                  {timeLeft}s
                </div>

                {/* Recording indicator */}
                {isRecording && (
                  <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-sm"
                    style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    Recording
                  </div>
                )}
              </div>

              {/* Transcript */}
              <div className="card p-4">
                <div className="text-xs mb-2 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  Your Answer
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)', minHeight: 60 }}>
                  {transcript || 'Click "Start Answering" and speak your answer...'}
                </p>
              </div>

              {/* Buttons */}
              <div className="flex gap-3">
                {!isRecording ? (
                  <button className="btn-primary flex-1 py-3 text-lg" onClick={startRecording}>
                    {transcript ? 'Re-record Answer 🔄' : 'Start Answering 🎙️'}
                  </button>
                ) : (
                  <button className="btn-ghost flex-1 py-3"
                    style={{ borderColor: 'var(--red)', color: 'var(--red)' }}
                    onClick={stopRecording}>
                    Stop Recording ■
                  </button>
                )}
                {!isRecording && transcript && (
                  <button className="btn-primary flex-1 py-3" onClick={nextQuestion}
                    style={{ background: scenario.color }}>
                    {qIndex < scenario.questions.length - 1 ? 'Next Question →' : 'Finish Session ✓'}
                  </button>
                )}
              </div>
            </div>

            {/* Right panel */}
            <div className="flex flex-col gap-4">
              {/* Progress */}
              <div className="card p-4">
                <h3 className="font-bold mb-3 text-sm" style={{ fontFamily: 'Syne, sans-serif' }}>Progress</h3>
                <div className="flex gap-1.5 flex-wrap">
                  {scenario.questions.map((_, i) => (
                    <div key={i} className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        background: i < qIndex ? scenario.color : i === qIndex ? scenario.color + '44' : 'var(--bg-elevated)',
                        color: i <= qIndex ? '#fff' : 'var(--text-muted)',
                        border: i === qIndex ? `2px solid ${scenario.color}` : 'none',
                      }}>
                      {i < qIndex ? '✓' : i + 1}
                    </div>
                  ))}
                </div>
              </div>

              {/* Current question */}
              <div className="card p-4">
                <h3 className="font-bold mb-2 text-sm" style={{ fontFamily: 'Syne, sans-serif' }}>
                  Question {qIndex + 1}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {scenario.questions[qIndex]}
                </p>
              </div>

              {/* Coaching tip */}
              <div className="card p-4 flex-1">
                <h3 className="font-bold mb-3 text-sm uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                  💡 Coaching Tip
                </h3>
                <AnimatePresence mode="wait">
                  <motion.p key={currentTip} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {currentTip}
                  </motion.p>
                </AnimatePresence>
              </div>

              <button className="btn-ghost py-2 text-sm" onClick={finishSession}
                style={{ color: 'var(--text-muted)' }}>
                End Session Early
              </button>
            </div>
          </div>
        )}

        {/* RESULT */}
        {phase === 'result' && (
          <div className="max-w-2xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
              <div className="card p-8 text-center">
                <div className="text-6xl mb-3">{scenario.icon}</div>
                <div className="text-5xl font-extrabold mb-2"
                  style={{ color: scoreColor, fontFamily: 'Syne, sans-serif' }}>{avgScore}%</div>
                <div className="text-xl font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {avgScore >= 85 ? '🏆 Excellent performance!' : avgScore >= 70 ? '✅ Good job!' : '💪 Keep practicing!'}
                </div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {allAnswers.length} of {scenario.questions.length} questions answered
                </div>
              </div>

              {/* Per question scores */}
              <div className="card p-5">
                <h3 className="font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Answer Breakdown</h3>
                <div className="flex flex-col gap-3">
                  {scenario.questions.slice(0, allAnswers.length).map((q, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{ background: scenario.color + '22', color: scenario.color }}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs mb-1 truncate" style={{ color: 'var(--text-muted)' }}>{q}</p>
                        <div className="h-1.5 rounded-full" style={{ background: 'var(--bg-elevated)' }}>
                          <div className="h-full rounded-full"
                            style={{ width: `${scores[i] || 0}%`, background: scenario.color }} />
                        </div>
                      </div>
                      <div className="text-sm font-bold flex-shrink-0"
                        style={{ color: scenario.color }}>{scores[i] || 0}%</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tips */}
              <div className="card p-5">
                <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>💡 Key Tips for {scenario.title}</h3>
                <div className="flex flex-col gap-2">
                  {tips.map((tip, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <span style={{ color: scenario.color }}>→</span>
                      <span style={{ color: 'var(--text-muted)' }}>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button className="btn-primary flex-1 py-3" onClick={startPractice}>Practice Again 🔄</button>
                <button className="btn-ghost flex-1 py-3" onClick={() => navigate('/scenarios')}>
                  Other Scenarios
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </motion.div>
    </div>
  )
}
