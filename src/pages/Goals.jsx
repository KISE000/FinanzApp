import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { getSavingsGoals, createSavingsGoal, updateSavingsGoal, deleteSavingsGoal } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { SkeletonCard } from '../components/Loading'
import { Plus, Edit2, Trash2, Target, Calendar, TrendingUp, Gift } from 'lucide-react'
import { format, parseISO, differenceInDays } from 'date-fns'
import { es } from 'date-fns/locale'

export default function Goals() {
  const { user } = useAuth()
  const { formatAmount } = useSettings()
  const toast = useToast()

  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showContributeModal, setShowContributeModal] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [selectedGoal, setSelectedGoal] = useState(null)
  const [contributeAmount, setContributeAmount] = useState('')

  const [form, setForm] = useState({
    name: '',
    target_amount: '',
    current_amount: '0',
    deadline: '',
    icon: '🎯'
  })

  const icons = ['🎯', '🏠', '🚗', '✈️', '💻', '📱', '🎓', '💍', '🏖️', '🎮', '👶', '💰']

  useEffect(() => {
    if (user) loadGoals()
  }, [user])

  const loadGoals = async () => {
    setLoading(true)
    try {
      const { data } = await getSavingsGoals(user.id)
      setGoals(data || [])
    } catch (err) {
      toast.error('Error al cargar las metas')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name || !form.target_amount) {
      toast.error('Por favor completa los campos requeridos')
      return
    }

    try {
      const goalData = {
        user_id: user.id,
        name: form.name,
        target_amount: parseFloat(form.target_amount),
        current_amount: parseFloat(form.current_amount) || 0,
        deadline: form.deadline || null,
        icon: form.icon
      }

      if (editingGoal) {
        await updateSavingsGoal(editingGoal.id, goalData)
        toast.success('Meta actualizada')
      } else {
        await createSavingsGoal(goalData)
        toast.success('Meta creada')
      }

      setShowModal(false)
      resetForm()
      loadGoals()
    } catch (err) {
      toast.error('Error al guardar la meta')
    }
  }

  const handleContribute = async (e) => {
    e.preventDefault()
    if (!contributeAmount || !selectedGoal) return

    try {
      const newAmount = parseFloat(selectedGoal.current_amount) + parseFloat(contributeAmount)
      await updateSavingsGoal(selectedGoal.id, { current_amount: newAmount })
      toast.success(`¡Agregaste ${formatAmount(parseFloat(contributeAmount))} a tu meta!`)
      setShowContributeModal(false)
      setContributeAmount('')
      loadGoals()
    } catch (err) {
      toast.error('Error al agregar fondos')
    }
  }

  const handleDelete = async (goal) => {
    if (!confirm(`¿Eliminar la meta "${goal.name}"?`)) return
    try {
      await deleteSavingsGoal(goal.id)
      toast.success('Meta eliminada')
      loadGoals()
    } catch (err) {
      toast.error('Error al eliminar')
    }
  }

  const handleEdit = (goal) => {
    setEditingGoal(goal)
    setForm({
      name: goal.name,
      target_amount: goal.target_amount.toString(),
      current_amount: goal.current_amount.toString(),
      deadline: goal.deadline || '',
      icon: goal.icon || '🎯'
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({ name: '', target_amount: '', current_amount: '0', deadline: '', icon: '🎯' })
    setEditingGoal(null)
  }

  const openContribute = (goal) => {
    setSelectedGoal(goal)
    setContributeAmount('')
    setShowContributeModal(true)
  }

  return (
    <div className="page">
      <style>{`
        .goals-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: var(--space-lg); }
        .goal-card { position: relative; overflow: hidden; }
        .goal-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: var(--space-lg); }
        .goal-icon { width: 56px; height: 56px; border-radius: var(--radius-lg); background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 1.75rem; }
        .goal-progress-circle { position: relative; width: 120px; height: 120px; margin: 0 auto var(--space-lg); }
        .goal-progress-text { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .goal-stats { display: flex; justify-content: space-between; padding-top: var(--space-md); border-top: 1px solid var(--glass-border); }
        .goal-stat { text-align: center; }
        .icon-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: var(--space-sm); margin-bottom: var(--space-lg); }
        .icon-btn { width: 44px; height: 44px; border: 2px solid var(--glass-border); border-radius: var(--radius-md); background: transparent; font-size: 1.25rem; cursor: pointer; transition: all var(--transition-fast); }
        .icon-btn:hover { border-color: var(--primary); }
        .icon-btn.active { border-color: var(--primary); background: rgba(139, 92, 246, 0.2); }
      `}</style>

      <div className="flex justify-between items-center mb-xl">
        <div>
          <h1 className="page-title">Metas de Ahorro</h1>
          <p className="page-subtitle">Alcanza tus objetivos financieros</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          <Plus size={20} /> Nueva Meta
        </button>
      </div>

      {loading ? (
        <div className="goals-grid">
          <SkeletonCard height={300} />
          <SkeletonCard height={300} />
        </div>
      ) : goals.length === 0 ? (
        <div className="glass-card-static">
          <div className="empty-state">
            <div className="empty-state-icon"><Target size={40} /></div>
            <h3 className="empty-state-title">Sin metas de ahorro</h3>
            <p className="empty-state-text">Crea metas para ahorrar hacia tus sueños</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Crear meta
            </button>
          </div>
        </div>
      ) : (
        <div className="goals-grid">
          {goals.map(goal => {
            const progress = (parseFloat(goal.current_amount) / parseFloat(goal.target_amount)) * 100
            const remaining = parseFloat(goal.target_amount) - parseFloat(goal.current_amount)
            const daysLeft = goal.deadline ? differenceInDays(parseISO(goal.deadline), new Date()) : null
            const isCompleted = progress >= 100
            const circumference = 2 * Math.PI * 52

            return (
              <div key={goal.id} className="glass-card goal-card">
                <div className="goal-header">
                  <div className="flex items-center gap-md">
                    <div className="goal-icon" style={{ background: isCompleted ? 'var(--gradient-success)' : 'var(--gradient-primary)' }}>
                      {goal.icon || '🎯'}
                    </div>
                    <div>
                      <h3>{goal.name}</h3>
                      {goal.deadline && (
                        <div className="text-sm text-muted flex items-center gap-xs">
                          <Calendar size={14} />
                          {format(parseISO(goal.deadline), "d 'de' MMM, yyyy", { locale: es })}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-xs">
                    <button className="btn-icon" onClick={() => handleEdit(goal)}><Edit2 size={16} /></button>
                    <button className="btn-icon" onClick={() => handleDelete(goal)} style={{ color: 'var(--accent-coral)' }}><Trash2 size={16} /></button>
                  </div>
                </div>

                {/* Progress Circle */}
                <div className="goal-progress-circle">
                  <svg width="120" height="120" style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="12" />
                    <circle 
                      cx="60" cy="60" r="52" fill="none" 
                      stroke={isCompleted ? 'var(--accent-green)' : 'var(--primary)'} 
                      strokeWidth="12" strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={circumference - (Math.min(progress, 100) / 100) * circumference}
                      style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                    />
                  </svg>
                  <div className="goal-progress-text">
                    <span style={{ fontSize: '1.5rem', fontWeight: 700 }}>{Math.min(progress, 100).toFixed(0)}%</span>
                    {isCompleted && <Gift size={20} color="var(--accent-green)" />}
                  </div>
                </div>

                <div className="text-center mb-lg">
                  <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>
                    {formatAmount(goal.current_amount)} <span className="text-muted text-sm">/ {formatAmount(goal.target_amount)}</span>
                  </div>
                </div>

                <div className="goal-stats">
                  <div className="goal-stat">
                    <div className="text-muted text-sm">Faltan</div>
                    <div style={{ fontWeight: 600, color: isCompleted ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                      {isCompleted ? '¡Completado!' : formatAmount(remaining)}
                    </div>
                  </div>
                  {daysLeft !== null && (
                    <div className="goal-stat">
                      <div className="text-muted text-sm">Días restantes</div>
                      <div style={{ fontWeight: 600, color: daysLeft < 30 ? 'var(--accent-orange)' : 'var(--text-primary)' }}>
                        {daysLeft > 0 ? daysLeft : 'Vencido'}
                      </div>
                    </div>
                  )}
                </div>

                {!isCompleted && (
                  <button className="btn btn-success btn-block mt-lg" onClick={() => openContribute(goal)}>
                    <TrendingUp size={18} /> Agregar Fondos
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingGoal ? 'Editar Meta' : 'Nueva Meta'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Icono</label>
            <div className="icon-grid">
              {icons.map(icon => (
                <button key={icon} type="button" className={`icon-btn ${form.icon === icon ? 'active' : ''}`} onClick={() => setForm(prev => ({ ...prev, icon }))}>
                  {icon}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label>Nombre de la Meta *</label>
            <input type="text" className="glass-input" placeholder="Ej: Vacaciones, Auto nuevo..." value={form.name} onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Monto Objetivo *</label>
              <input type="number" className="glass-input" placeholder="0.00" value={form.target_amount} onChange={(e) => setForm(prev => ({ ...prev, target_amount: e.target.value }))} step="0.01" min="0" required />
            </div>
            <div className="form-group">
              <label>Ahorrado Actualmente</label>
              <input type="number" className="glass-input" placeholder="0.00" value={form.current_amount} onChange={(e) => setForm(prev => ({ ...prev, current_amount: e.target.value }))} step="0.01" min="0" />
            </div>
          </div>
          <div className="form-group">
            <label>Fecha Límite (Opcional)</label>
            <input type="date" className="glass-input" value={form.deadline} onChange={(e) => setForm(prev => ({ ...prev, deadline: e.target.value }))} />
          </div>
          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{editingGoal ? 'Guardar' : 'Crear Meta'}</button>
          </div>
        </form>
      </Modal>

      {/* Contribute Modal */}
      <Modal isOpen={showContributeModal} onClose={() => setShowContributeModal(false)} title="Agregar Fondos" size="sm">
        <form onSubmit={handleContribute}>
          <div className="text-center mb-lg">
            <div style={{ fontSize: '2rem' }}>{selectedGoal?.icon}</div>
            <h4>{selectedGoal?.name}</h4>
          </div>
          <div className="form-group">
            <label>Monto a Agregar</label>
            <input type="number" className="glass-input" placeholder="0.00" value={contributeAmount} onChange={(e) => setContributeAmount(e.target.value)} step="0.01" min="0" required autoFocus />
          </div>
          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowContributeModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-success">Agregar</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
