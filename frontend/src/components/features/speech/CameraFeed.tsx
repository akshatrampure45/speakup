import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
import { motion } from 'framer-motion'

interface Props {
  isActive: boolean
  showOverlay?: boolean
}

export interface CameraFeedHandle {
  captureSnapshot: () => string
}

const CameraFeed = forwardRef<CameraFeedHandle, Props>(({ isActive, showOverlay = true }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useImperativeHandle(ref, () => ({
    captureSnapshot: () => {
      if (!videoRef.current) return ''
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 320
        canvas.height = 180
        const ctx = canvas.getContext('2d')!
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/jpeg', 0.7)
      } catch { return '' }
    }
  }))

  useEffect(() => {
    if (isActive) startCamera()
    else stopCamera()
    return () => stopCamera()
  }, [isActive])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: 'user' },
        audio: true,
      })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch (err) {
      console.error('Camera access denied:', err)
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  return (
    <div className="relative rounded-2xl overflow-hidden"
      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', aspectRatio: '16/9' }}>
      {!isActive ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
          <div className="text-6xl">📷</div>
          <p style={{ color: 'var(--text-muted)' }}>Camera will start when session begins</p>
        </div>
      ) : (
        <>
          <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover scale-x-[-1]" />
          {showOverlay && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium"
            style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}>
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            LIVE
          </motion.div>
        </>
      )}
    </div>
  )
})

CameraFeed.displayName = 'CameraFeed'
export default CameraFeed
