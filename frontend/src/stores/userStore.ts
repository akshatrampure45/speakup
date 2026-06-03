import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UserState {
  xp: number
  streak: number
  sessionsCompleted: number
  lastSessionDate: string | null
  addXP: (amount: number) => void
  completeSession: () => void
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      xp: 0,
      streak: 0,
      sessionsCompleted: 0,
      lastSessionDate: null,

      addXP: (amount) => set((state) => ({ xp: state.xp + amount })),

      completeSession: () => {
        const today = new Date().toDateString()
        const last  = get().lastSessionDate

        set((state) => ({
          sessionsCompleted: state.sessionsCompleted + 1,
          lastSessionDate: today,
          streak: last === new Date(Date.now() - 86400000).toDateString()
            ? state.streak + 1
            : last === today
            ? state.streak
            : 1,
        }))
      },
    }),
    { name: 'speakup-user' }
  )
)
