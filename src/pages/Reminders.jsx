import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { getPaymentReminders, createPaymentReminder, updatePaymentReminder, deletePaymentReminder } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { SkeletonList } from '../components/Loading'
import { Plus, Edit2, Trash2, Bell, Calendar, Check, AlertCircle, Clock, Repeat } from 'lucide-react'
import { format, parseISO, isToday, isTomorrow, isPast, differenceInDays } from 'date-fns'
import { es } from 'date-fns/locale'

export default function Reminders() {
  const { user } = useAuth()
  const { formatAmount } = useSettings()
  const toast = useToast()

  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingReminder, setEditingReminder] = useState(null)

  const [form, setForm] = useState({
    title: '',
    amount: '',
    due_date: format(new Date(), 'yyyy-MM-dd'),
    recurring: false,
    frequency: 'monthly',
    paid: false
  })

  useEffect(() => {
    if (user) loadReminders()
  }, [user])

  const loadReminders = async () => {
    setLoading(true)
    try {
      const { data } = await getPaymentReminders(user.id)
      setReminders(data || [])
    } catch (err) {
      toast.error('Error al cargar los recordatorios')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.due_date) {
      toast.error('Por favor completa los campos requeridos')
      return
    }

    try {
      const reminderData = {
        user_id: user.id,
        title: form.title,
        amount: parseFloat(form.amount) || 0,
        due_date: form.due_date,
        recurring: form.recurring,
        frequency: form.frequency,
        paid: form.paid
      }

      if (editingReminder) {
        await updatePaymentReminder(editingReminder.id, reminderData)
        toast.success('Recordatorio actualizado')
      } else {
        await createPaymentReminder(reminderData)
        toast.success('Recordatorio creado')
      }

      setShowModal(false)
      resetForm()
      loadReminders()
    } catch (err) {
      toast.error('Error al guardar')
    }
  }

  const handleMarkPaid = async (reminder) => {
    try {
      if (reminder.recurring) {
        // For recurring, create next occurrence
        const nextDate = new Date(reminder.due_date)
        if (reminder.frequency === 'weekly') nextDate.setDate(nextDate.getDate() + 7)
        else if (reminder.frequency === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1)
        else if (reminder.frequency === 'yearly') nextDate.setFullYear(nextDate.getFullYear() + 1)
        
        await updatePaymentReminder(reminder.id, { due_date: format(nextDate, 'yyyy-MM-dd') })
        toast.success('Pago registrado, siguiente fecha actualizada')
      } else {
        await updatePaymentReminder(reminder.id, { paid: true })
        toast.success('Pago registrado')
      }
      loadReminders()
    } catch (err) {
      toast.error('Error al actualizar')
    }
  }

  const handleDelete = async (reminder) => {
    if (!confirm('¿Eliminar este recordatorio?')) return
    try {
      await deletePaymentReminder(reminder.id)
      toast.success('Recordatorio eliminado')
      loadReminders()
    } catch (err) {
      toast.error('Error al eliminar')
    }
  }

  const handleEdit = (reminder) => {
    setEditingReminder(reminder)
    setForm({
      title: reminder.title,
      amount: reminder.amount?.toString() || '',
      due_date: reminder.due_date,
      recurring: reminder.recurring,
      frequency: reminder.frequency || 'monthly',
      paid: reminder.paid
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({ title: '', amount: '', due_date: format(new Date(), 'yyyy-MM-dd'), recurring: false, frequency: 'monthly', paid: false })
    setEditingReminder(null)
  }

  const getStatus = (reminder) => {
    if (reminder.paid) return { label: 'Pagado', color: 'var(--accent-green)', icon: Check }
    const date = parseISO(reminder.due_date)
    if (isPast(date) && !isToday(date)) return { label: 'Vencido', color: 'var(--accent-coral)', icon: AlertCircle }
    if (isToday(date)) return { label: 'Hoy', color: 'var(--accent-orange)', icon: Clock }
    if (isTomorrow(date)) return { label: 'Mañana', color: 'var(--accent-orange)', icon: Clock }
    const days = differenceInDays(date, new Date())
    if (days <= 7) return { label: `En ${days} días`, color: 'var(--primary)', icon: Calendar }
    return { label: format(date, "d MMM", { locale: es }), color: 'var(--text-muted)', icon: Calendar }
  }

  // Group reminders
  const pendingReminders = reminders.filter(r => !r.paid).sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
  const paidReminders = reminders.filter(r => r.paid)

  // Calculate total pending
  const totalPending = pendingReminders.reduce((sum, r) => sum + parseFloat(r.amount || 0), 0)

  return (
    <div className="page">
      <style>{`
        .reminder-item { display: flex; align-items: center; gap: var(--space-md); padding: var(--space-md) var(--space-lg); border-bottom: 1px solid var(--glass-border); transition: background var(--transition-fast); }
        .reminder-item:hover { background: var(--glass-bg); }
        .reminder-item:last-child { border-bottom: none; }
        .reminder-status { display: flex; align-items: center; gap: var(--space-xs); padding: var(--space-xs) var(--space-sm); border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 600; }
        .reminder-info { flex: 1; min-width: 0; }
        .reminder-actions { display: flex; gap: var(--space-xs); opacity: 0; transition: opacity var(--transition-fast); }
        .reminder-item:hover .reminder-actions { opacity: 1; }
        .summary-row { display: flex; gap: var(--space-lg); margin-bottom: var(--space-xl); }
        .summary-card { flex: 1; padding: var(--space-lg); text-align: center; }
        .toggle-btn { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-sm) var(--space-md); background: transparent; border: 2px solid var(--glass-border); border-radius: var(--radius-md); color: var(--text-secondary); cursor: pointer; transition: all var(--transition-fast); }
        .toggle-btn.active { border-color: var(--primary); background: rgba(139, 92, 246, 0.1); color: var(--primary); }
      `}</style>

      <div className="flex justify-between items-center mb-xl">
        <div>
          <h1 className="page-title">Recordatorios de Pago</h1>
          <p className="page-subtitle">No olvides tus pagos importantes</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
          <Plus size={20} /> Nuevo Recordatorio
        </button>
      </div>

      {/* Summary */}
      <div className="summary-row">
        <div className="glass-card summary-card">
          <div className="text-muted text-sm mb-sm">Pagos Pendientes</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{pendingReminders.length}</div>
        </div>
        <div className="glass-card summary-card">
          <div className="text-muted text-sm mb-sm">Total por Pagar</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent-coral)' }}>{formatAmount(totalPending)}</div>
        </div>
      </div>

      {loading ? (
        <div className="glass-card-static"><SkeletonList count={4} /></div>
      ) : reminders.length === 0 ? (
        <div className="glass-card-static">
          <div className="empty-state">
            <div className="empty-state-icon"><Bell size={40} /></div>
            <h3 className="empty-state-title">Sin recordatorios</h3>
            <p className="empty-state-text">Crea recordatorios para no olvidar tus pagos</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Crear recordatorio
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Pending */}
          {pendingReminders.length > 0 && (
            <div className="glass-card-static mb-lg">
              <h3 className="mb-md">Pendientes</h3>
              {pendingReminders.map(reminder => {
                const status = getStatus(reminder)
                const StatusIcon = status.icon
                return (
                  <div key={reminder.id} className="reminder-item">
                    <div className="reminder-status" style={{ background: `${status.color}20`, color: status.color }}>
                      <StatusIcon size={14} />
                      {status.label}
                    </div>
                    <div className="reminder-info">
                      <div style={{ fontWeight: 500 }}>{reminder.title}</div>
                      <div className="text-sm text-muted flex items-center gap-sm">
                        {format(parseISO(reminder.due_date), "d 'de' MMMM, yyyy", { locale: es })}
                        {reminder.recurring && <span className="flex items-center gap-xs"><Repeat size={12} /> {reminder.frequency === 'monthly' ? 'Mensual' : reminder.frequency === 'weekly' ? 'Semanal' : 'Anual'}</span>}
                      </div>
                    </div>
                    {reminder.amount > 0 && (
                      <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{formatAmount(reminder.amount)}</div>
                    )}
                    <button className="btn btn-success btn-sm" onClick={() => handleMarkPaid(reminder)}>
                      <Check size={16} /> Pagado
                    </button>
                    <div className="reminder-actions">
                      <button className="btn-icon" onClick={() => handleEdit(reminder)}><Edit2 size={16} /></button>
                      <button className="btn-icon" onClick={() => handleDelete(reminder)} style={{ color: 'var(--accent-coral)' }}><Trash2 size={16} /></button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Paid */}
          {paidReminders.length > 0 && (
            <div className="glass-card-static" style={{ opacity: 0.7 }}>
              <h3 className="mb-md text-muted">Pagados</h3>
              {paidReminders.slice(0, 5).map(reminder => (
                <div key={reminder.id} className="reminder-item">
                  <div className="reminder-status" style={{ background: 'rgba(16, 185, 129, 0.2)', color: 'var(--accent-green)' }}>
                    <Check size={14} /> Pagado
                  </div>
                  <div className="reminder-info">
                    <div style={{ fontWeight: 500, textDecoration: 'line-through' }}>{reminder.title}</div>
                  </div>
                  {reminder.amount > 0 && <div className="text-muted">{formatAmount(reminder.amount)}</div>}
                  <button className="btn-icon" onClick={() => handleDelete(reminder)} style={{ color: 'var(--accent-coral)' }}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingReminder ? 'Editar Recordatorio' : 'Nuevo Recordatorio'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Título *</label>
            <input type="text" className="glass-input" placeholder="Ej: Pago de luz, Netflix..." value={form.title} onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Monto (Opcional)</label>
              <input type="number" className="glass-input" placeholder="0.00" value={form.amount} onChange={(e) => setForm(prev => ({ ...prev, amount: e.target.value }))} step="0.01" min="0" />
            </div>
            <div className="form-group">
              <label>Fecha de Vencimiento *</label>
              <input type="date" className="glass-input" value={form.due_date} onChange={(e) => setForm(prev => ({ ...prev, due_date: e.target.value }))} required />
            </div>
          </div>
          <div className="form-group">
            <button type="button" className={`toggle-btn ${form.recurring ? 'active' : ''}`} onClick={() => setForm(prev => ({ ...prev, recurring: !prev.recurring }))}>
              <Repeat size={18} /> Pago Recurrente
            </button>
          </div>
          {form.recurring && (
            <div className="form-group">
              <label>Frecuencia</label>
              <select className="glass-select" value={form.frequency} onChange={(e) => setForm(prev => ({ ...prev, frequency: e.target.value }))}>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensual</option>
                <option value="yearly">Anual</option>
              </select>
            </div>
          )}
          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
            <button type="submit" className="btn btn-primary">{editingReminder ? 'Guardar' : 'Crear'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
