import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings, CURRENCIES } from '../contexts/SettingsContext'
import { getCategories, createCategory, deleteCategory } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { 
  Settings as SettingsIcon, 
  Moon, 
  Sun, 
  Coins, 
  Tag, 
  Plus, 
  Trash2, 
  User,
  LogOut,
  ChevronRight
} from 'lucide-react'

const DEFAULT_CATEGORIES = [
  { name: 'Alimentación', icon: '🍔', type: 'expense', color: '#F43F5E' },
  { name: 'Transporte', icon: '🚗', type: 'expense', color: '#F59E0B' },
  { name: 'Entretenimiento', icon: '🎮', type: 'expense', color: '#8B5CF6' },
  { name: 'Salud', icon: '🏥', type: 'expense', color: '#10B981' },
  { name: 'Educación', icon: '📚', type: 'expense', color: '#06B6D4' },
  { name: 'Hogar', icon: '🏠', type: 'expense', color: '#EC4899' },
  { name: 'Ropa', icon: '👕', type: 'expense', color: '#6366F1' },
  { name: 'Servicios', icon: '💡', type: 'expense', color: '#14B8A6' },
  { name: 'Salario', icon: '💰', type: 'income', color: '#10B981' },
  { name: 'Freelance', icon: '💻', type: 'income', color: '#8B5CF6' },
  { name: 'Inversiones', icon: '📈', type: 'income', color: '#06B6D4' },
  { name: 'Otros Ingresos', icon: '🎁', type: 'income', color: '#F59E0B' }
]

const ICONS = ['🍔', '🚗', '🏠', '💡', '🎮', '📚', '🏥', '👕', '✈️', '🛒', '💰', '💻', '📈', '🎁', '🎵', '📱', '⚽', '🎬', '💳', '🔧']

export default function Settings() {
  const { user, signOut, updateProfile } = useAuth()
  const { settings, updateSettings, toggleTheme, getCurrency, currencies } = useSettings()
  const toast = useToast()

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [categoryForm, setCategoryForm] = useState({ name: '', icon: '📦', type: 'expense' })

  useEffect(() => {
    if (user) loadCategories()
  }, [user])

  const loadCategories = async () => {
    setLoading(true)
    try {
      const { data } = await getCategories(user.id)
      setCategories(data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    if (!categoryForm.name) {
      toast.error('El nombre es requerido')
      return
    }

    try {
      await createCategory({
        user_id: user.id,
        name: categoryForm.name,
        icon: categoryForm.icon,
        type: categoryForm.type,
        color: '#8B5CF6'
      })
      toast.success('Categoría creada')
      setShowCategoryModal(false)
      setCategoryForm({ name: '', icon: '📦', type: 'expense' })
      loadCategories()
    } catch (err) {
      toast.error('Error al crear categoría')
    }
  }

  const handleDeleteCategory = async (category) => {
    if (!confirm(`¿Eliminar la categoría "${category.name}"?`)) return
    try {
      await deleteCategory(category.id)
      toast.success('Categoría eliminada')
      loadCategories()
    } catch (err) {
      toast.error('Error al eliminar')
    }
  }

  const initializeDefaultCategories = async () => {
    if (!confirm('¿Crear las categorías predeterminadas? Esto no eliminará las existentes.')) return
    
    try {
      for (const cat of DEFAULT_CATEGORIES) {
        await createCategory({ ...cat, user_id: user.id })
      }
      toast.success('Categorías creadas')
      loadCategories()
    } catch (err) {
      toast.error('Error al crear categorías')
    }
  }

  const handleCurrencyChange = (currency) => {
    updateSettings({ currency })
    toast.success(`Moneda cambiada a ${currencies[currency].name}`)
  }

  return (
    <div className="page">
      <style>{`
        .settings-section { margin-bottom: var(--space-xl); }
        .settings-section h2 { font-size: 1.25rem; margin-bottom: var(--space-md); display: flex; align-items: center; gap: var(--space-sm); }
        .setting-item { display: flex; align-items: center; justify-content: space-between; padding: var(--space-md) var(--space-lg); border-bottom: 1px solid var(--glass-border); }
        .setting-item:last-child { border-bottom: none; }
        .setting-label { display: flex; align-items: center; gap: var(--space-md); }
        .setting-icon { width: 40px; height: 40px; border-radius: var(--radius-md); background: var(--glass-bg); display: flex; align-items: center; justify-content: center; color: var(--primary); }
        .currency-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: var(--space-md); }
        .currency-option { padding: var(--space-md); border: 2px solid var(--glass-border); border-radius: var(--radius-md); cursor: pointer; transition: all var(--transition-fast); text-align: center; }
        .currency-option:hover { border-color: var(--primary); }
        .currency-option.active { border-color: var(--primary); background: rgba(139, 92, 246, 0.1); }
        .currency-symbol { font-size: 1.5rem; font-weight: 700; margin-bottom: var(--space-xs); }
        .category-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--space-md); }
        .category-item { display: flex; align-items: center; gap: var(--space-md); padding: var(--space-md); background: var(--glass-bg); border-radius: var(--radius-md); }
        .category-item-icon { font-size: 1.5rem; }
        .icon-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: var(--space-xs); margin-bottom: var(--space-lg); }
        .icon-btn { width: 36px; height: 36px; border: 2px solid var(--glass-border); border-radius: var(--radius-sm); background: transparent; font-size: 1rem; cursor: pointer; transition: all var(--transition-fast); }
        .icon-btn:hover { border-color: var(--primary); }
        .icon-btn.active { border-color: var(--primary); background: rgba(139, 92, 246, 0.2); }
      `}</style>

      <div className="page-header mb-xl">
        <h1 className="page-title">Configuración</h1>
        <p className="page-subtitle">Personaliza tu experiencia</p>
      </div>

      {/* Theme */}
      <div className="settings-section">
        <h2><SettingsIcon size={20} /> Apariencia</h2>
        <div className="glass-card-static">
          <div className="setting-item">
            <div className="setting-label">
              <div className="setting-icon">
                {settings.theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
              </div>
              <div>
                <div style={{ fontWeight: 500 }}>Tema</div>
                <div className="text-sm text-muted">{settings.theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'}</div>
              </div>
            </div>
            <button className="btn btn-secondary" onClick={toggleTheme}>
              {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              Cambiar
            </button>
          </div>
        </div>
      </div>

      {/* Currency */}
      <div className="settings-section">
        <h2><Coins size={20} /> Moneda</h2>
        <div className="glass-card-static">
          <div className="currency-grid">
            {Object.values(currencies).map(currency => (
              <div
                key={currency.code}
                className={`currency-option ${settings.currency === currency.code ? 'active' : ''}`}
                onClick={() => handleCurrencyChange(currency.code)}
              >
                <div className="currency-symbol">{currency.symbol}</div>
                <div style={{ fontWeight: 500 }}>{currency.code}</div>
                <div className="text-sm text-muted">{currency.name}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="settings-section">
        <h2><Tag size={20} /> Categorías</h2>
        <div className="glass-card-static">
          <div className="flex justify-between items-center mb-lg">
            <span className="text-muted">{categories.length} categorías</span>
            <div className="flex gap-md">
              {categories.length === 0 && (
                <button className="btn btn-secondary btn-sm" onClick={initializeDefaultCategories}>
                  Crear Predeterminadas
                </button>
              )}
              <button className="btn btn-primary btn-sm" onClick={() => setShowCategoryModal(true)}>
                <Plus size={16} /> Nueva Categoría
              </button>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="empty-state">
              <p className="text-muted">No tienes categorías. Crea algunas o usa las predeterminadas.</p>
            </div>
          ) : (
            <div className="category-grid">
              {categories.map(cat => (
                <div key={cat.id} className="category-item">
                  <span className="category-item-icon">{cat.icon}</span>
                  <div className="flex-1">
                    <div style={{ fontWeight: 500 }}>{cat.name}</div>
                    <div className="text-xs text-muted">{cat.type === 'income' ? 'Ingreso' : 'Gasto'}</div>
                  </div>
                  <button className="btn-icon" onClick={() => handleDeleteCategory(cat)} style={{ color: 'var(--accent-coral)' }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Account */}
      <div className="settings-section">
        <h2><User size={20} /> Cuenta</h2>
        <div className="glass-card-static">
          <div className="setting-item">
            <div className="setting-label">
              <div className="setting-icon"><User size={20} /></div>
              <div>
                <div style={{ fontWeight: 500 }}>Email</div>
                <div className="text-sm text-muted">{user?.email}</div>
              </div>
            </div>
          </div>
          <div className="setting-item">
            <div className="setting-label">
              <div className="setting-icon" style={{ color: 'var(--accent-coral)' }}><LogOut size={20} /></div>
              <div>
                <div style={{ fontWeight: 500 }}>Cerrar Sesión</div>
                <div className="text-sm text-muted">Salir de tu cuenta</div>
              </div>
            </div>
            <button className="btn btn-danger btn-sm" onClick={signOut}>
              <LogOut size={16} /> Cerrar Sesión
            </button>
          </div>
        </div>
      </div>

      {/* Category Modal */}
      <Modal isOpen={showCategoryModal} onClose={() => setShowCategoryModal(false)} title="Nueva Categoría" size="sm">
        <form onSubmit={handleCreateCategory}>
          <div className="form-group">
            <label>Icono</label>
            <div className="icon-grid">
              {ICONS.map(icon => (
                <button key={icon} type="button" className={`icon-btn ${categoryForm.icon === icon ? 'active' : ''}`} onClick={() => setCategoryForm(prev => ({ ...prev, icon }))}>
                  {icon}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label>Nombre</label>
            <input type="text" className="glass-input" placeholder="Nombre de la categoría" value={categoryForm.name} onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))} required />
          </div>
          <div className="form-group">
            <label>Tipo</label>
            <select className="glass-select" value={categoryForm.type} onChange={(e) => setCategoryForm(prev => ({ ...prev, type: e.target.value }))}>
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
              <option value="both">Ambos</option>
            </select>
          </div>
          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowCategoryModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary">Crear</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
