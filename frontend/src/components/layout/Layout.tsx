import { Outlet, NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'

const navItems = [
  { to: '/',          icon: '🏠', label: 'Home'         },
  { to: '/dashboard', icon: '📊', label: 'Dashboard'    },
  { to: '/speech',    icon: '🎤', label: 'Speech'       },
  { to: '/body',      icon: '🧍', label: 'Body Language'},
  { to: '/posture',   icon: '🪑', label: 'Posture'      },
  { to: '/voice',     icon: '🎵', label: 'Voice'        },
  { to: '/eyes',      icon: '👁️', label: 'Eye Contact'  },
  { to: '/games',     icon: '🎮', label: 'Games'        },
  { to: '/scenarios', icon: '🎭', label: 'Scenarios'    },
  { to: '/breathing', icon: '🌬️', label: 'Breathing'    },
]

export default function Layout() {
  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -80, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-64 flex flex-col py-8 px-4 fixed h-full z-40"
        style={{
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div className="mb-10 px-2">
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif', color: 'var(--accent)' }}>
            🎤 SpeakUp
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>AI Speaking Coach</p>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'text-white'
                    : 'hover:text-white'
                }`
              }
              style={({ isActive }) => ({
                background:  isActive ? 'var(--accent)' : 'transparent',
                color:       isActive ? '#fff' : 'var(--text-muted)',
                boxShadow:   isActive ? '0 0 16px var(--accent-glow)' : 'none',
              })}
            >
              <span className="text-lg">{item.icon}</span>
              <span style={{ fontFamily: 'DM Sans, sans-serif' }}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom badge */}
        <div className="px-2 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Built with ❤️ · Free Forever
          </p>
        </div>
      </motion.aside>

      {/* Main content */}
      <main className="flex-1 ml-64 min-h-screen">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="p-8"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  )
}
