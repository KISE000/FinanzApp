import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { getBudgets, createBudget, updateBudget, deleteBudget, getCategories, getTransactions } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { SkeletonCard } from '../components/Loading'
import { Plus, Edit2, Trash2, PiggyBank, AlertTriangle } from 'lucide-react'
import { format, startOfMonth, endOfMonth } from 'date-fns'

export default function Budgets() {
  const { user } = useAuth()
  const { formatAmount } = useSettings()
  const toast = useToast()

  const [budgets, setBudgets] = useState([])
  const [categories, setCategories] = useState([])
  const [spending, setSpending] = useState({})
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingBudget, setEditingBudget] = useState(null)

  const [form, setForm] = useState({
    category_id: '',
    amount: '',
    period: 'monthly'
  })

  useEffect(() => {
    if (user) loadData()
  }, [user])

  const loadData = async () => {
    setLoading(true)
    try {
      const now = new Date()
      const monthStart = format(startOfMonth(now), 'yyyy-MM-dd')
      const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd')

      const [budgetsRes, categoriesRes, transactionsRes] = await Promise.all([
        getBudgets(user.id),
        getCategories(user.id),
        getTransactions(user.id, { startDate: monthStart, endDate: monthEnd, type: 'expense' })
      ])

      setBudgets(budgetsRes.data || [])
      setCategories(categoriesRes.data || [])

      // Calculate spending per category
      const spendingMap = {}
      ;(transactionsRes.data || []).forEach(t => {
        if (t.category_id) {
          spendingMap[t.category_id] = (spendingMap[t.category_id] || 0) + parseFloat(t.amount)
        }
      })
      setSpending(spendingMap)
    } catch (err) {
      toast.error('Error al cargar los presupuestos')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.category_id || !form.amount) {
      toast.error('Por favor completa todos los campos')
      return
    }

    try {
      const budgetData = {
        user_id: user.id,
        category_id: form.category_id,
        amount: parseFloat(form.amount),
        period: form.period
      }

      if (editingBudget) {
        await updateBudget(editingBudget.id, budgetData)
        toast.success('Presupuesto actualizado')
      } else {
        await createBudget(budgetData)
        toast.success('Presupuesto creado')
      }

      setShowModal(false)
      resetForm()
      loadData()
    } catch (err) {
      toast.error('Error al guardar el presupuesto')
    }
  }

  const handleDelete = async (budget) => {
    if (!confirm('¿Eliminar este presupuesto?')) return
    try {
      await deleteBudget(budget.id)
      toast.success('Presupuesto eliminado')
      loadData()
    } catch (err) {
      toast.error('Error al eliminar')
    }
  }

  const handleEdit = (budget) => {
    setEditingBudget(budget)
    setForm({
      category_id: budget.category_id,
      amount: budget.amount.toString(),
      period: budget.period
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({ category_id: '', amount: '', period: 'monthly' })
    setEditingBudget(null)
  }

  const getProgressColor = (percentage) => {
    if (percentage >= 100) return 'var(--accent-coral)'
    if (percentage >= 80) return 'var(--accent-orange)'
    return 'var(--accent-green)'
  }

  return (
    <div className="page">
      <style>{`
        .budget-card { position: relative; overflow: hidden; }
        .budget-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--space-md); }
        .budget-category { display: flex; align-items: center; gap: var(--space-sm); }
        .budget-amounts { display: flex; justify-content: space-between; margin-top: var(--space-md); font-size: 0.875rem; }
        .budget-warning { display: flex; align-items: center; gap: var(--space-xs); color: var(--accent-coral); font-size: 0.8rem; margin-top: var(--space-sm); }
        .budgets-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: var(--space-lg); }
      `}</style>

      <div className="flex justify-between items-center mb-xl">
        <div>
          <h1 className="page-title">Presupuestos</h1>
          <p className="page-subtitle">Controla tus gastos por categoría</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          <Plus size={20} /> Nuevo Presupuesto
        </button>
      </div>

      {loading ? (
        <div className="budgets-grid">
          <SkeletonCard height={180} />
          <SkeletonCard height={180} />
        </div>
      ) : budgets.length === 0 ? (
        <div className="glass-card-static">
          <div className="empty-state">
            <div className="empty-state-icon"><PiggyBank size={40} /></div>
            <h3 className="empty-state-title">Sin presupuestos</h3>
            <p className="empty-state-text">Crea presupuestos para controlar tus gastos</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Crear presupuesto
            </button>
          </div>
        </div>
      ) : (
        <div className="budgets-grid">
          {budgets.map(budget => {
            const spent = spending[budget.category_id] || 0
            const percentage = (spent / budget.amount) * 100
            const remaining = budget.amount - spent

            return (
              <div key={budget.id} className="glass-card budget-card">
                <div className="budget-header">
                  <div className="budget-category">
                    <span style={{ fontSize: '1.5rem' }}>{budget.category?.icon || '📦'}</span>
                    <div>
                      <h4>{budget.category?.name || 'Sin categoría'}</h4>
                      <span className="text-sm text-muted">Mensual</span>
                    </div>
                  </div>
                  <div className="flex gap-xs">
                    <button className="btn-icon" onClick={() => handleEdit(budget)}><Edit2 size={16} /></button>
                    <button className="btn-icon" onClick={() => handleDelete(budget)} style={{ color: 'var(--accent-coral)' }}><Trash2 size={16} /></button>
                  </div>
                </div>

                <div style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 'var(--space-sm)' }}>
                  {formatAmount(spent)} <span className="text-muted text-sm">/ {formatAmount(budget.amount)}</span>
                </div>

                <div className="progress-bar" style={{ height: 10 }}>
                  <div 
                    className="progress-fill" 
                    style={{ 
                      width: `${Math.min(percentage, 100)}%`,
                      background: getProgressColor(percentage)
                    }} 
                  />
                </div>

                <div className="budget-amounts">
                  <span>{percentage.toFixed(0)}% usado</span>
                  <span style={{ color: remaining >= 0 ? 'var(--accent-green)' : 'var(--accent-coral)' }}>
                    {remaining >= 0 ? `Quedan ${formatAmount(remaining)}` : `Excedido ${formatAmount(Math.abs(remaining))}`}
                  </span>
                </div>

                {percentage >= 80 && (
                  <div className="budget-warning">
                    <AlertTriangle size={14} />
                    {percentage >= 100 ? '¡Presupuesto excedido!' : 'Cerca del límite'}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingBudget ? 'Editar Presupuesto' : 'Nuevo Presupuesto'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Categoría *</label>
            <select className="glass-select" value={form.category_id} onChange={(e) => setForm(prev => ({ ...prev, category_id: e.target.value }))} required>
              <option value="">Seleccionar categoría</option>
              {categories.filter(c => c.type === 'expense' || c.type === 'both').map(cat => (
                <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Monto del Presupuesto *</label>
            <input type="number" className="glass-input" placeholder="0.00" value={form.amount} onChange={(e) => setForm(prev => ({ ...prev, amount: e.target.value }))} step="0.01" min="0" required />
          </div>
          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{editingBudget ? 'Guardar' : 'Crear'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
