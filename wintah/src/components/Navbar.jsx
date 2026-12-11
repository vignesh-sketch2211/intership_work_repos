import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Task', to: '/task' },
  { label: 'AI Chat', to: '/ai' },
  { label: 'PDF Chat', to: '/pdf-chat' },
  { label: 'Chat', to: '/chat' },
  { label: 'Products', to: '/products' },
  { label: 'About', to: '/about' },
  { label: 'Service', to: '/service' },
  { label: 'Contact', to: '/contact' },
]

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className="top-nav">
      <button type="button" className="nav-brand" onClick={() => navigate('/')}>
        NORTHWAY<span>°</span>
      </button>

      <nav aria-label="Primary navigation">
        {NAV_ITEMS.map(({ label, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="nav-auth">
        {isAuthenticated ? (
          <>
            <span className="nav-user-pill">{user?.name || user?.email}</span>
            <button type="button" className="nav-contact" onClick={handleLogout}>
              Logout <span>↗</span>
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="nav-auth-link">
              Login
            </NavLink>
            <NavLink to="/register" className="nav-contact nav-contact-link">
              Register <span>↗</span>
            </NavLink>
          </>
        )}
      </div>
    </header>
  )
}
