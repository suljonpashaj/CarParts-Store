import { NavLink, Outlet, useNavigate } from 'react-router-dom'

const navLinks = [
  { to: '/admin',        label: 'Home',   end: true },
  { to: '/admin/parts',  label: 'Parts'  },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/users',  label: 'Users'  },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const handleSignOut = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[#111] text-white">

      {/* Top nav */}
      <div className="sticky top-0 z-30 bg-[#111]/95 backdrop-blur-sm border-b border-white/8">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between gap-8">

          {/* Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-white font-black text-lg tracking-[0.25em] uppercase">CarParts</span>
            <span className="text-white/20 text-xs tracking-[0.2em] uppercase border border-white/15 px-2 py-0.5 rounded-sm">
              Admin
            </span>
          </div>

          {/* Nav links */}
          <nav className="flex items-center gap-1">
            {navLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `px-4 py-2 text-xs tracking-[0.15em] uppercase transition-colors ${
                    isActive ? 'text-white' : 'text-white/35 hover:text-white/70'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* User + sign out */}
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-white/30 text-xs hidden sm:block">{user?.name}</span>
            <button
              onClick={handleSignOut}
              className="text-white/30 hover:text-white/70 text-xs tracking-widest uppercase transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>

      {/* Page content */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        <Outlet />
      </div>
    </div>
  )
}
