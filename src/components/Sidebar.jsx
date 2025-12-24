import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  PiggyBank,
  Target,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
  Coins
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/transactions', icon: ArrowLeftRight, label: 'Transacciones' },
  { path: '/accounts', icon: Wallet, label: 'Cuentas' },
  { path: '/budgets', icon: PiggyBank, label: 'Presupuestos' },
  { path: '/goals', icon: Target, label: 'Metas' },
  { path: '/reminders', icon: Bell, label: 'Recordatorios' },
  { path: '/reports', icon: BarChart3, label: 'Reportes' },
  { path: '/settings', icon: Settings, label: 'Configuración' }
]

export default function Sidebar() {
  const { user, signOut } = useAuth()
  const { settings, toggleTheme } = useSettings()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const getUserInitials = () => {
    if (!user?.email) return '?'
    return user.email.charAt(0).toUpperCase()
  }

  return (
    <>
      {/* Mobile menu button */}
      <button 
        className="mobile-menu-btn"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="sidebar-overlay"
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 99,
            display: 'none'
          }}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="nav-brand">
          <div className="nav-brand-icon">
            <Coins size={28} color="white" />
          </div>
          <span className="nav-brand-text text-gradient">FinanzApp</span>
        </div>

        {/* Navigation */}
        <nav className="nav-menu">
          {navItems.map((item) => (
            <div key={item.path} className="nav-item">
              <NavLink
                to={item.path}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setIsOpen(false)}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </NavLink>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="nav-footer">
          {/* Theme toggle */}
          <button 
            className="nav-link"
            onClick={toggleTheme}
            style={{ width: '100%', border: 'none', cursor: 'pointer' }}
          >
            {settings.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            <span>{settings.theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'}</span>
          </button>

          {/* User info */}
          <div className="flex items-center gap-md p-md mt-md" style={{ 
            background: 'var(--glass-bg)', 
            borderRadius: 'var(--radius-md)' 
          }}>
            <div className="avatar">{getUserInitials()}</div>
            <div className="flex-1 truncate">
              <div className="text-sm truncate">{user?.email}</div>
            </div>
            <button 
              className="btn-icon"
              onClick={handleSignOut}
              title="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
