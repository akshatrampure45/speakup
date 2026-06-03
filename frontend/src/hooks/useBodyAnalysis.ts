import { useRef, useState, useEffect, useCallback } from 'react'

export interface BodyStats {
  postureScore: number
  movementScore: number
  presenceScore: number
  overallScore: number
  feedback: string[]
  faceDetected: boolean
}

export function useBodyAnalysis(isActive: boolean, videoEl: HTMLVideoElement | null, canvasEl: HTMLCanvasElement | null) {
  const [stats, setStats] = useState<BodyStats>({
    postureScore: 0, movementScore: 0, presenceScore: 0,
    overallScore: 0, feedback: [], faceDetected: false,
  })

  const animFrameRef    = useRef<number | null>(null)
  const prevFrameRef    = useRef<ImageData | null>(null)
  const movementHistRef = useRef<number[]>([])
  const offscreenRef    = useRef<HTMLCanvasElement | null>(null)

  const analyze = useCallback(() => {
    if (!videoEl || !canvasEl || videoEl.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(analyze)
      return
    }

    const w = videoEl.videoWidth  || 640
    const h = videoEl.videoHeight || 480

    if (!offscreenRef.current) offscreenRef.current = document.createElement('canvas')
    const off = offscreenRef.current
    off.width = w; off.height = h
    const offCtx = off.getContext('2d')!

    offCtx.save()
    offCtx.translate(w, 0)
    offCtx.scale(-1, 1)
    offCtx.drawImage(videoEl, 0, 0, w, h)
    offCtx.restore()

    const frame = offCtx.getImageData(0, 0, w, h)

    // Motion Detection
    let motionScore = 50
    if (prevFrameRef.current) {
      const prev = prevFrameRef.current.data
      const curr = frame.data
      let diff = 0, count = 0
      for (let i = 0; i < curr.length; i += 4 * 8) {
        diff += Math.abs(curr[i] - prev[i]) + Math.abs(curr[i+1] - prev[i+1]) + Math.abs(curr[i+2] - prev[i+2])
        count++
      }
      const avgDiff = diff / count
      motionScore = avgDiff < 2 ? 20 : avgDiff < 5 ? 50 : avgDiff < 25 ? 85 : avgDiff < 50 ? 65 : 30
    }
    prevFrameRef.current = frame

    movementHistRef.current.push(motionScore)
    if (movementHistRef.current.length > 30) movementHistRef.current.shift()
    const smoothMotion = Math.round(movementHistRef.current.reduce((a, b) => a + b, 0) / movementHistRef.current.length)

    // Skin/Face Detection
    const cx = Math.floor(w * 0.3), cy = Math.floor(h * 0.1)
    const cw = Math.floor(w * 0.4), ch = Math.floor(h * 0.5)
    let skinPixels = 0, totalPixels = 0
    const data = frame.data

    for (let y = cy; y < cy + ch; y += 4) {
      for (let x = cx; x < cx + cw; x += 4) {
        const idx = (y * w + x) * 4
        const r = data[idx], g = data[idx+1], b = data[idx+2]
        if (r > 60 && g > 40 && b > 20 && r > g && r > b && (r - g) > 15 && r < 250) skinPixels++
        totalPixels++
      }
    }

    const skinRatio     = totalPixels > 0 ? skinPixels / totalPixels : 0
    const faceDetected  = skinRatio > 0.08
    const presenceScore = Math.min(100, Math.round(skinRatio * 500))

    // Posture Score
    const leftBrightness  = getBrightness(data, w, 0, Math.floor(h * 0.4), Math.floor(w * 0.4), Math.floor(h * 0.6))
    const rightBrightness = getBrightness(data, w, Math.floor(w * 0.6), Math.floor(h * 0.4), w, Math.floor(h * 0.6))
    const symmetry        = 1 - Math.min(1, Math.abs(leftBrightness - rightBrightness) / 50)
    const postureScore    = Math.round(faceDetected ? Math.min(100, symmetry * 70 + presenceScore * 0.3) : 0)
    const overallScore    = faceDetected ? Math.round((postureScore * 0.4 + smoothMotion * 0.3 + presenceScore * 0.3)) : 0

    // Feedback
    const feedback: string[] = []
    if (!faceDetected) {
      feedback.push('📷 Make sure your face and upper body are visible in the camera')
    } else {
      if (postureScore < 50)       feedback.push('🪑 Sit/stand straight — keep your shoulders level and back')
      else if (postureScore < 75)  feedback.push('✅ Decent posture — try to keep shoulders back a little more')
      else                         feedback.push('⭐ Excellent posture! You look confident and professional')

      if (smoothMotion < 30)       feedback.push('🗣️ Add more hand gestures — movement keeps your audience engaged')
      else if (smoothMotion > 80)  feedback.push('✋ You\'re moving a lot — try to use deliberate, controlled gestures')
      else                         feedback.push('👌 Good movement balance — your gestures look natural')

      if (presenceScore < 30)      feedback.push('📐 Move a bit closer to the camera — you look too far away')
      else if (presenceScore > 85) feedback.push('📐 You\'re a bit too close — step back slightly')
      else                         feedback.push('📏 Perfect distance from camera — good framing!')
    }

    // Draw overlay
    canvasEl.width = w; canvasEl.height = h
    const ctx = canvasEl.getContext('2d')!
    ctx.clearRect(0, 0, w, h)

    if (faceDetected) {
      ctx.strokeStyle = postureScore > 60 ? '#22c55e' : '#f97316'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 3])
      ctx.strokeRect(cx, cy, cw, ch)
      ctx.setLineDash([])

      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(8, 8, 130, 32)
      ctx.fillStyle = overallScore > 60 ? '#22c55e' : '#f97316'
      ctx.font = 'bold 14px Syne, sans-serif'
      ctx.fillText(`Body Score: ${overallScore}%`, 16, 28)
    }

    setStats({ postureScore, movementScore: smoothMotion, presenceScore, overallScore, feedback, faceDetected })
    animFrameRef.current = requestAnimationFrame(analyze)
  }, [videoEl, canvasEl])

  useEffect(() => {
    if (!isActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      prevFrameRef.current    = null
      movementHistRef.current = []
      setStats({ postureScore: 0, movementScore: 0, presenceScore: 0, overallScore: 0, feedback: [], faceDetected: false })
      return
    }
    animFrameRef.current = requestAnimationFrame(analyze)
    return () => { if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current) }
  }, [isActive, analyze])

  return stats
}

function getBrightness(data: Uint8ClampedArray, w: number, x1: number, y1: number, x2: number, y2: number) {
  let sum = 0, count = 0
  for (let y = y1; y < y2; y += 4) {
    for (let x = x1; x < x2; x += 4) {
      const idx = (y * w + x) * 4
      sum += (data[idx] + data[idx+1] + data[idx+2]) / 3
      count++
    }
  }
  return count > 0 ? sum / count : 0
}
