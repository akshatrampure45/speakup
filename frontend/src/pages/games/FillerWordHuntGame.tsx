import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'

// Words Chrome WILL transcribe
const TEXT_FILLERS = ['like', 'you know', 'basically', 'literally', 'actually', 'i mean', 'sort of', 'kind of']

interface FillerEvent {
  word: string
  time: number
}

export default function FillerWordHuntGame() {
  const navigate = useNavigate()
  const [phase,        setPhase]        = useState<'intro' | 'playing' | 'result'>('intro')
  const [timeLeft,     setTimeLeft]     = useState(60)
  const [fillerEvents, setFillerEvents] = useState<FillerEvent[]>([])
  const [showBuzz,     setShowBuzz]     = useState(false)
  const [lastFiller,   setLastFiller]   = useState('')
  const [transcript,   setTranscript]   = useState('')
  const [isListening,  setIsListening]  = useState(false)


  const recognitionRef = useRef<any>(null)
  const timerRef       = useRef<ReturnType<typeof setInterval> | null>(null)
  const audioCtxRef    = useRef<AudioContext | null>(null)
  const analyserRef    = useRef<AnalyserNode | null>(null)
  const streamRef      = useRef<MediaStream | null>(null)
  const animFrameRef   = useRef<number | null>(null)
  const startTimeRef   = useRef<number>(0)
  const fillerRef      = useRef<FillerEvent[]>([])
  const processedRef   = useRef<Set<string>>(new Set())



  const triggerBuzz = (word: string) => {
    const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000)
    const event   = { word, time: elapsed }
    fillerRef.current.push(event)
    setFillerEvents([...fillerRef.current])
    setLastFiller(word)
    setShowBuzz(true)
    setTimeout(() => setShowBuzz(false), 1200)
  }

  const startAudioAnalysis = async (stream: MediaStream) => {
    const audioCtx = new AudioContext()
    audioCtxRef.current = audioCtx
    const analyser = audioCtx.createAnalyser()
    analyser.fftSize = 512
    analyserRef.current = analyser
    const source = audioCtx.createMediaStreamSource(stream)
    source.connect(analyser)

    const dataArray = new Uint8Array(analyser.frequencyBinCount)

    const detect = () => {
      analyser.getByteFrequencyData(dataArray)

      // Volume
      const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length
      const vol = Math.min(100, Math.round(avg * 2.5))

      const d = umUhDetector.current
      const isSpeaking = vol > 12
      animFrameRef.current = requestAnimationFrame(detect)
    }
    detect()
  }

  const startGame = async () => {
    fillerRef.current    = []
    processedRef.current = new Set()
    setFillerEvents([])
    setTimeLeft(60)
    setTranscript('')
    setPhase('playing')
    setIsListening(false)
    startTimeRef.current = Date.now()

    // Get mic stream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      streamRef.current = stream
      await startAudioAnalysis(stream)
    } catch {
      alert('Microphone access denied. Please allow microphone and try again.')
      setPhase('intro')
      return
    }

    // Speech recognition for text-based fillers
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition()
      recognition.continuous     = true
      recognition.interimResults = true
      recognition.lang           = 'en-US'
      recognitionRef.current     = recognition

      recognition.onstart = () => setIsListening(true)

      recognition.onresult = (e: any) => {
        const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000)
        let fullText  = ''
        for (let i = 0; i < e.results.length; i++) {
          fullText += e.results[i][0].transcript + ' '
        }
        const lower = fullText.toLowerCase()
        setTranscript(lower)

        // Detect text-based fillers
        for (const filler of TEXT_FILLERS) {
          let idx = 0
          while ((idx = lower.indexOf(filler, idx)) !== -1) {
            const key = `${filler}-${idx}`
            if (!processedRef.current.has(key)) {
              processedRef.current.add(key)
              const event = { word: filler, time: elapsed }
              fillerRef.current.push(event)
              setFillerEvents([...fillerRef.current])
              setLastFiller(filler)
              setShowBuzz(true)
              setTimeout(() => setShowBuzz(false), 1200)
            }
            idx += filler.length
          }
        }
      }

      recognition.onend = () => {
        if (timerRef.current) { try { recognition.start() } catch {} }
        else setIsListening(false)
      }

      try { recognition.start() } catch {}
    }

    // Timer
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { endGame(); return 0 }
        return t - 1
      })
    }, 1000)
  }

  const endGame = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    if (recognitionRef.current) { try { recognitionRef.current.stop() } catch {} }
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    if (audioCtxRef.current) audioCtxRef.current.close()
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    setIsListening(false)
    setPhase('result')
  }

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (recognitionRef.current) { try { recognitionRef.current.stop() } catch {} }
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    if (audioCtxRef.current) audioCtxRef.current.close()
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
  }, [])

  const score      = Math.max(0, 100 - fillerEvents.length * 10)
  const scoreColor = score >= 80 ? '#22c55e' : score >= 50 ? '#f97316' : '#ef4444'

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <button onClick={() => navigate('/games')} className="mb-6 text-sm flex items-center gap-2"
          style={{ color: 'var(--text-muted)' }}>← Back to Games</button>

        <h1 className="text-4xl font-extrabold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>Filler Word Hunt 🎤</h1>
        <p className="mb-8" style={{ color: 'var(--text-muted)' }}>Speak for 60 seconds without filler words. Buzzer fires when detected!</p>

        {phase === 'intro' && (
          <motion.div className="flex flex-col gap-4">
            <div className="card p-6">
              <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>Detected Filler Words</h3>
              <div className="flex flex-wrap gap-2">
                {TEXT_FILLERS.map(w => (
                  <span key={w} className="px-3 py-1 rounded-full text-sm"
                    style={{ background: '#f59e0b22', color: '#f59e0b' }}>{w}</span>
                ))}
              </div>
            </div>
            <div className="card p-6">
              <h3 className="font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>How to play</h3>
              <ul className="text-sm flex flex-col gap-2" style={{ color: 'var(--text-muted)' }}>
                <li>🎙️ Allow microphone when asked</li>
                <li>🗣️ Speak about any topic for 60 seconds</li>
                <li>🚨 Buzzer fires for every filler word</li>
                <li>🏆 Score = 100 - (10 × filler count)</li>
              </ul>
            </div>
            <button className="btn-primary py-4 text-lg" onClick={startGame}>Start Game 🎤</button>
          </motion.div>
        )}

        {phase === 'playing' && (
          <motion.div className="flex flex-col gap-4">
            <div className="card p-6 text-center">
              <div className="text-7xl font-extrabold font-mono mb-2"
                style={{ color: timeLeft <= 10 ? '#ef4444' : 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
                {timeLeft}
              </div>
              <div className="flex items-center justify-center gap-2 mb-3" style={{ color: 'var(--text-muted)' }}>
                <span className="w-2 h-2 rounded-full animate-pulse"
                  style={{ background: isListening ? '#22c55e' : '#f97316' }} />
                {isListening ? 'Listening...' : 'Mic starting...'}
              </div>

            </div>

            <AnimatePresence>
              {showBuzz && (
                <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="card p-4 text-center text-2xl font-bold"
                  style={{ background: '#ef444422', border: '2px solid #ef4444', color: '#ef4444' }}>
                  🚨 Filler detected: "{lastFiller}"!
                </motion.div>
              )}
            </AnimatePresence>

            <div className="card p-4 flex items-center justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Filler words detected</span>
              <span className="text-3xl font-extrabold"
                style={{ color: fillerEvents.length === 0 ? '#22c55e' : '#ef4444', fontFamily: 'Syne, sans-serif' }}>
                {fillerEvents.length}
              </span>
            </div>

            <div className="card p-4">
              <div className="text-xs mb-2 uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>Live Transcript</div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)', minHeight: 48 }}>
                {transcript || 'Start speaking...'}
              </p>
            </div>

            <button className="btn-ghost py-3" style={{ borderColor: 'var(--red)', color: 'var(--red)' }} onClick={endGame}>
              End Early ■
            </button>
          </motion.div>
        )}

        {phase === 'result' && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
            <div className="card p-8 text-center">
              <div className="text-6xl font-extrabold mb-2" style={{ color: scoreColor, fontFamily: 'Syne, sans-serif' }}>{score}</div>
              <div className="text-xl font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>
                {score >= 90 ? '🏆 Outstanding!' : score >= 70 ? '✅ Well done!' : score >= 50 ? '💪 Keep practicing!' : '🎯 Keep going!'}
              </div>
              <div style={{ color: 'var(--text-muted)' }}>{fillerEvents.length} filler words detected</div>
            </div>

            {fillerEvents.length > 0 && (
              <div className="card p-5">
                <h3 className="font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>Timeline</h3>
                <div className="flex flex-wrap gap-2">
                  {fillerEvents.map((e, i) => (
                    <span key={i} className="px-3 py-1 rounded-full text-sm"
                      style={{ background: '#ef444422', color: '#ef4444' }}>
                      "{e.word}" @ {e.time}s
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="card p-5">
              <h3 className="font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>💡 Tip</h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {fillerEvents.length === 0
                  ? "Perfect! Zero filler words — you speak with great clarity!"
                  : "When you feel the urge to say 'um', just pause silently instead. Silence sounds confident!"}
              </p>
            </div>

            <div className="flex gap-3">
              <button className="btn-primary flex-1 py-3" onClick={startGame}>Play Again 🔄</button>
              <button className="btn-ghost flex-1 py-3" onClick={() => navigate('/games')}>Back to Games</button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  )
}
