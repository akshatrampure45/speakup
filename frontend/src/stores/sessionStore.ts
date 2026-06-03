import Dexie, { type Table } from 'dexie'

// ── Types ─────────────────────────────────────────────────────
export interface MinuteSnapshot {
  minute: number
  eyeContact: number
  confidence: number
  pace: number
  volume: number
}

export interface SessionRecord {
  id?: number
  date: string           // ISO string
  duration: number       // seconds
  scenario: string       // e.g. "Speech Practice"
  thumbnail: string      // base64 PNG screenshot
  overallScore: number   // 0-100
  stats: {
    eyeContact: number
    confidence: number
    pace: number
    volume: number
  }
  timeline: MinuteSnapshot[]   // per-minute breakdown
  tips: string[]               // AI tips received during session
  fillerWords: string[]
}

// ── Dexie Database ────────────────────────────────────────────
class SpeakUpDB extends Dexie {
  sessions!: Table<SessionRecord>

  constructor() {
    super('speakup-db')
    this.version(1).stores({
      sessions: '++id, date, scenario, overallScore',
    })
  }
}

export const db = new SpeakUpDB()

// ── Helper functions ──────────────────────────────────────────

export async function saveSession(session: Omit<SessionRecord, 'id'>): Promise<number> {
  return await db.sessions.add(session)
}

export async function getAllSessions(): Promise<SessionRecord[]> {
  return await db.sessions.orderBy('date').reverse().toArray()
}

export async function getSession(id: number): Promise<SessionRecord | undefined> {
  return await db.sessions.get(id)
}

export async function deleteSession(id: number): Promise<void> {
  await db.sessions.delete(id)
}

export async function clearAllSessions(): Promise<void> {
  await db.sessions.clear()
}

// Capture a thumbnail from the video element
export function captureVideoThumbnail(videoEl: HTMLVideoElement): string {
  try {
    const canvas = document.createElement('canvas')
    canvas.width  = 320
    canvas.height = 180
    const ctx = canvas.getContext('2d')!
    // Mirror the video (since we flip it with CSS)
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.7)
  } catch {
    return ''
  }
}

// Calculate overall score from stats
export function calcOverallScore(stats: SessionRecord['stats']): number {
  return Math.round((stats.eyeContact + stats.confidence + stats.pace + stats.volume) / 4)
}
