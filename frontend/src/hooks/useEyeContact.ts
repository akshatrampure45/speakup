import { useRef, useEffect, useState, useCallback } from 'react'

export interface EyeContactStats {
  currentScore: number      // 0-100 right now
  sessionAverage: number    // average over whole session
  totalFrames: number
  contactFrames: number
  isLookingAtCamera: boolean
}

interface UseEyeContactOptions {
  isActive: boolean
  videoElement: HTMLVideoElement | null
  canvasElement: HTMLCanvasElement | null
}

// MediaPipe Face Mesh landmark indices for eyes
const LEFT_EYE_INDICES  = [33, 160, 158, 133, 153, 144]
const RIGHT_EYE_INDICES = [362, 385, 387, 263, 373, 380]
const LEFT_IRIS         = [474, 475, 476, 477]
const RIGHT_IRIS        = [469, 470, 471, 472]

function getCenter(landmarks: {x:number,y:number}[], indices: number[]) {
  const pts = indices.map(i => landmarks[i])
  return {
    x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
    y: pts.reduce((s, p) => s + p.y, 0) / pts.length,
  }
}

function getEyeAspectRatio(landmarks: {x:number,y:number,z:number}[], indices: number[]) {
  const [p1, p2, p3, p4, p5, p6] = indices.map(i => landmarks[i])
  const vertical1 = Math.hypot(p2.x - p6.x, p2.y - p6.y)
  const vertical2 = Math.hypot(p3.x - p5.x, p3.y - p5.y)
  const horizontal = Math.hypot(p1.x - p4.x, p1.y - p4.y)
  return (vertical1 + vertical2) / (2 * horizontal)
}

export function useEyeContact({ isActive, videoElement, canvasElement }: UseEyeContactOptions) {
  const [stats, setStats] = useState<EyeContactStats>({
    currentScore: 0,
    sessionAverage: 0,
    totalFrames: 0,
    contactFrames: 0,
    isLookingAtCamera: false,
  })

  const faceMeshRef    = useRef<any>(null)
  const animFrameRef   = useRef<number | null>(null)
  const statsRef       = useRef({ totalFrames: 0, contactFrames: 0, scoreHistory: [] as number[] })
  const scriptLoadedRef = useRef(false)

  const loadMediaPipe = useCallback(async () => {
    if (scriptLoadedRef.current) return
    // Load MediaPipe from CDN
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Failed to load MediaPipe'))
      document.head.appendChild(script)
    })
    scriptLoadedRef.current = true
  }, [])

  const processResults = useCallback((results: any) => {
    if (!canvasElement || !videoElement) return
    const ctx = canvasElement.getContext('2d')!
    canvasElement.width  = videoElement.videoWidth  || 640
    canvasElement.height = videoElement.videoHeight || 480

    // Clear canvas
    ctx.clearRect(0, 0, canvasElement.width, canvasElement.height)

    if (!results.multiFaceLandmarks?.length) {
      statsRef.current.totalFrames++
      return
    }

    const landmarks = results.multiFaceLandmarks[0]
    statsRef.current.totalFrames++

    // Calculate eye aspect ratios (detect if eyes are open)
    const leftEAR  = getEyeAspectRatio(landmarks, LEFT_EYE_INDICES)
    const rightEAR = getEyeAspectRatio(landmarks, RIGHT_EYE_INDICES)
    const eyesOpen = (leftEAR + rightEAR) / 2 > 0.2

    // Get iris position relative to eye bounds
    const leftIrisCenter  = getCenter(landmarks, LEFT_IRIS)
    const rightIrisCenter = getCenter(landmarks, RIGHT_IRIS)
    const leftEyeCenter   = getCenter(landmarks, LEFT_EYE_INDICES)
    const rightEyeCenter  = getCenter(landmarks, RIGHT_EYE_INDICES)

    // How centered is the iris in the eye? (0 = perfect center = looking at camera)
    const leftOffset  = Math.hypot(leftIrisCenter.x  - leftEyeCenter.x,  leftIrisCenter.y  - leftEyeCenter.y)
    const rightOffset = Math.hypot(rightIrisCenter.x - rightEyeCenter.x, rightIrisCenter.y - rightEyeCenter.y)
    const avgOffset   = (leftOffset + rightOffset) / 2

    // Face direction — check if face is roughly centered/frontal
    const noseTip   = landmarks[1]
    const faceCenter = { x: 0.5, y: 0.5 }
    const faceOffset = Math.hypot(noseTip.x - faceCenter.x, noseTip.y - faceCenter.y)

    // Score calculation
    const irisScore  = Math.max(0, 100 - avgOffset * 2000)
    const faceScore  = Math.max(0, 100 - faceOffset * 150)
    const openScore  = eyesOpen ? 100 : 0
    const rawScore   = (irisScore * 0.5 + faceScore * 0.3 + openScore * 0.2)
    const score      = Math.round(Math.min(100, Math.max(0, rawScore)))
    const isLooking  = score > 55 && eyesOpen

    if (isLooking) statsRef.current.contactFrames++
    statsRef.current.scoreHistory.push(score)
    if (statsRef.current.scoreHistory.length > 30) statsRef.current.scoreHistory.shift()

    const smoothScore = Math.round(
      statsRef.current.scoreHistory.reduce((a, b) => a + b, 0) / statsRef.current.scoreHistory.length
    )
    const sessionAvg  = Math.round(
      (statsRef.current.contactFrames / statsRef.current.totalFrames) * 100
    )

    setStats({
      currentScore: smoothScore,
      sessionAverage: sessionAvg,
      totalFrames: statsRef.current.totalFrames,
      contactFrames: statsRef.current.contactFrames,
      isLookingAtCamera: isLooking,
    })

    // Draw eye landmarks on canvas
    ctx.save()
    // Mirror to match flipped video
    ctx.translate(canvasElement.width, 0)
    ctx.scale(-1, 1)

    const drawEye = (indices: number[], color: string) => {
      ctx.beginPath()
      indices.forEach((idx, i) => {
        const p = landmarks[idx]
        const x = p.x * canvasElement.width
        const y = p.y * canvasElement.height
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.stroke()
    }

    const eyeColor = isLooking ? '#22c55e' : '#ef4444'
    drawEye(LEFT_EYE_INDICES,  eyeColor)
    drawEye(RIGHT_EYE_INDICES, eyeColor)

    // Draw iris dots
    ;[...LEFT_IRIS, ...RIGHT_IRIS].forEach(idx => {
      const p = landmarks[idx]
      ctx.beginPath()
      ctx.arc(p.x * canvasElement.width, p.y * canvasElement.height, 2, 0, Math.PI * 2)
      ctx.fillStyle = isLooking ? '#22c55e' : '#f97316'
      ctx.fill()
    })

    ctx.restore()
  }, [canvasElement, videoElement])

  useEffect(() => {
    if (!isActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      statsRef.current = { totalFrames: 0, contactFrames: 0, scoreHistory: [] }
      setStats({ currentScore: 0, sessionAverage: 0, totalFrames: 0, contactFrames: 0, isLookingAtCamera: false })
      return
    }

    let stopped = false

    const init = async () => {
      try {
        await loadMediaPipe()
        if (stopped) return

        const { FaceMesh } = (window as any)
        const faceMesh = new FaceMesh({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
        })

        faceMesh.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,   // enables iris landmarks
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        })

        faceMesh.onResults(processResults)
        faceMeshRef.current = faceMesh

        const detect = async () => {
          if (stopped || !videoElement || videoElement.readyState < 2) {
            if (!stopped) animFrameRef.current = requestAnimationFrame(detect)
            return
          }
          try {
            await faceMesh.send({ image: videoElement })
          } catch { /* ignore frame errors */ }
          if (!stopped) animFrameRef.current = requestAnimationFrame(detect)
        }

        detect()
      } catch (err) {
        console.error('MediaPipe init error:', err)
      }
    }

    init()

    return () => {
      stopped = true
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [isActive, videoElement, loadMediaPipe, processResults])

  return stats
}
