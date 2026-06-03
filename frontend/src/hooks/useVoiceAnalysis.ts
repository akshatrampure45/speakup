import { useRef, useState, useEffect, useCallback } from 'react'

export interface VoiceStats {
  volume: number        // 0-100
  pitch: number         // Hz
  pitchScore: number    // 0-100 (how good the pitch variation is)
  pace: number          // words per minute estimate
  paceScore: number     // 0-100
  isSpeaking: boolean
  fillerCount: number
  volumeHistory: number[]  // last 50 volume readings for waveform
}

export function useVoiceAnalysis(isActive: boolean) {
  const [stats, setStats] = useState<VoiceStats>({
    volume: 0, pitch: 0, pitchScore: 0,
    pace: 0, paceScore: 0, isSpeaking: false,
    fillerCount: 0, volumeHistory: [],
  })

  const audioCtxRef     = useRef<AudioContext | null>(null)
  const analyserRef     = useRef<AnalyserNode | null>(null)
  const streamRef       = useRef<MediaStream | null>(null)
  const animFrameRef    = useRef<number | null>(null)
  const silenceTimer    = useRef<number>(0)
  const speakingTime    = useRef<number>(0)
  const fillerCountRef  = useRef<number>(0)
  const volumeHistRef   = useRef<number[]>(Array(50).fill(0))
  const pitchHistRef    = useRef<number[]>([])

  const getPitch = useCallback((buffer: Float32Array, sampleRate: number): number => {
    // Autocorrelation pitch detection
    const SIZE = buffer.length
    let rms = 0
    for (let i = 0; i < SIZE; i++) rms += buffer[i] * buffer[i]
    rms = Math.sqrt(rms / SIZE)
    if (rms < 0.01) return 0

    let r1 = 0, r2 = SIZE - 1
    for (let i = 0; i < SIZE / 2; i++) if (Math.abs(buffer[i]) < 0.2) { r1 = i; break }
    for (let i = 1; i < SIZE / 2; i++) if (Math.abs(buffer[SIZE - i]) < 0.2) { r2 = SIZE - i; break }

    const buf2 = buffer.slice(r1, r2)
    const c = new Array(buf2.length).fill(0)
    for (let i = 0; i < buf2.length; i++)
      for (let j = 0; j < buf2.length - i; j++)
        c[i] += buf2[j] * buf2[j + i]

    let d = 0
    while (c[d] > c[d + 1]) d++
    let maxVal = -1, maxPos = -1
    for (let i = d; i < buf2.length; i++) {
      if (c[i] > maxVal) { maxVal = c[i]; maxPos = i }
    }
    if (maxPos < 0) return 0

    let T0 = maxPos
    const x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1]
    const a = (x1 + x3 - 2 * x2) / 2
    const b = (x3 - x1) / 2
    if (a) T0 -= b / (2 * a)
    return sampleRate / T0
  }, [])

  useEffect(() => {
    if (!isActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (audioCtxRef.current) audioCtxRef.current.close()
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      audioCtxRef.current = null
      analyserRef.current = null
      streamRef.current   = null
      silenceTimer.current  = 0
      speakingTime.current  = 0
      fillerCountRef.current = 0
      volumeHistRef.current  = Array(50).fill(0)
      pitchHistRef.current   = []
      setStats({ volume: 0, pitch: 0, pitchScore: 0, pace: 0, paceScore: 0, isSpeaking: false, fillerCount: 0, volumeHistory: [] })
      return
    }

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        streamRef.current = stream

        const audioCtx = new AudioContext()
        audioCtxRef.current = audioCtx

        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 2048
        analyserRef.current = analyser

        const source = audioCtx.createMediaStreamSource(stream)
        source.connect(analyser)

        const bufferLength = analyser.fftSize
        const dataArray    = new Float32Array(bufferLength)
        const freqArray    = new Uint8Array(analyser.frequencyBinCount)

        let frameCount = 0

        const analyze = () => {
          analyser.getFloatTimeDomainData(dataArray)
          analyser.getByteFrequencyData(freqArray)

          // Volume (RMS)
          let sum = 0
          for (let i = 0; i < bufferLength; i++) sum += dataArray[i] * dataArray[i]
          const rms    = Math.sqrt(sum / bufferLength)
          const volume = Math.min(100, Math.round(rms * 400))

          // Update volume history for waveform
          volumeHistRef.current = [...volumeHistRef.current.slice(1), volume]

          const isSpeaking = volume > 8
          if (isSpeaking) {
            speakingTime.current++
            silenceTimer.current = 0
          } else {
            silenceTimer.current++
          }

          // Pitch detection (every 4 frames for performance)
          let pitch = 0
          if (frameCount % 4 === 0 && isSpeaking) {
            pitch = getPitch(dataArray, audioCtx.sampleRate)
            if (pitch > 80 && pitch < 400) {
              pitchHistRef.current.push(pitch)
              if (pitchHistRef.current.length > 100) pitchHistRef.current.shift()
            }
          }

          // Pitch score — good variation = higher score
          let pitchScore = 0
          if (pitchHistRef.current.length > 5) {
            const avg = pitchHistRef.current.reduce((a, b) => a + b, 0) / pitchHistRef.current.length
            const variance = pitchHistRef.current.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / pitchHistRef.current.length
            const stdDev = Math.sqrt(variance)
            // Good variance = 20-60 Hz std dev
            pitchScore = Math.min(100, Math.round((stdDev / 40) * 100))
          }

          // Pace estimate — based on speaking/silence pattern
          const totalFrames   = speakingTime.current + silenceTimer.current
          const speakingRatio = totalFrames > 0 ? speakingTime.current / totalFrames : 0
          // Estimate WPM: avg speaker ~130 WPM, ratio of speaking time
          const estimatedWPM  = Math.round(speakingRatio * 150)
          // Good pace: 120-150 WPM
          const paceScore = estimatedWPM < 80  ? Math.round(estimatedWPM / 80 * 60)
                          : estimatedWPM > 180 ? Math.max(0, 100 - (estimatedWPM - 180) * 2)
                          : Math.round(70 + ((estimatedWPM - 80) / 70) * 30)

          frameCount++

          setStats({
            volume,
            pitch:        pitch > 80 && pitch < 400 ? Math.round(pitch) : 0,
            pitchScore,
            pace:         estimatedWPM,
            paceScore:    Math.min(100, paceScore),
            isSpeaking,
            fillerCount:  fillerCountRef.current,
            volumeHistory: [...volumeHistRef.current],
          })

          animFrameRef.current = requestAnimationFrame(analyze)
        }

        analyze()
      } catch (err) {
        console.error('Microphone error:', err)
      }
    }

    init()
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (audioCtxRef.current) audioCtxRef.current.close()
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    }
  }, [isActive, getPitch])

  return stats
}
