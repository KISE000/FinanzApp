import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { 
  getTransactions, 
  createTransaction, 
  updateTransaction, 
  deleteTransaction,
  getAccounts,
  getCategories,
  updateAccount
} from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { SkeletonList } from '../components/Loading'
import {
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Edit2,
  Trash2,
  X,
  Calendar,
  Download
} from 'lucide-react'
import { format, parseISO, startOfMonth, endOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'

export default function Transactions() {
  const { user } = useAuth()
  const { formatAmount } = useSettings()
  const toast = useToast()

  const [transactions, setTransactions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)
  
  // Filters
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterAccount, setFilterAccount] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [dateRange, setDateRange] = useState({
    start: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    end: format(endOfMonth(new Date()), 'yyyy-MM-dd')
  })

  // Form state
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    description: '',
    account_id: '',
    category_id: '',
    date: format(new Date(), 'yyyy-MM-dd')
  })

  useEffect(() => {
    if (user) {
      loadData()
    }
  }, [user, dateRange])

  const loadData = async () => {
    setLoading(true)
    try {
      const [transRes, accRes, catRes] = await Promise.all([
        getTransactions(user.id, { 
          startDate: dateRange.start, 
          endDate: dateRange.end 
        }),
        getAccounts(user.id),
        getCategories(user.id)
      ])

      setTransactions(transRes.data || [])
      setAccounts(accRes.data || [])
      setCategories(catRes.data || [])
    } catch (err) {
      toast.error('Error al cargar las transacciones')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!form.amount || !form.account_id) {
      toast.error('Por favor completa los campos requeridos')
      return
    }

    try {
      const transactionData = {
        user_id: user.id,
        type: form.type,
        amount: parseFloat(form.amount),
        description: form.description,
        account_id: form.account_id,
        category_id: form.category_id || null,
        date: form.date
      }

      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, transactionData)
        toast.success('Transacción actualizada')
      } else {
        await createTransaction(transactionData)
        
        // Update account balance
        const account = accounts.find(a => a.id === form.account_id)
        if (account) {
          const newBalance = form.type === 'income' 
            ? parseFloat(account.balance) + parseFloat(form.amount)
            : parseFloat(account.balance) - parseFloat(form.amount)
          await updateAccount(account.id, { balance: newBalance })
        }
        
        toast.success('Transacción registrada')
      }

      setShowModal(false)
      resetForm()
      loadData()
    } catch (err) {
      toast.error('Error al guardar la transacción')
    }
  }

  const handleDelete = async (transaction) => {
    if (!confirm('¿Estás seguro de eliminar esta transacción?')) return

    try {
      await deleteTransaction(transaction.id)
      
      // Revert account balance
      const account = accounts.find(a => a.id === transaction.account_id)
      if (account) {
        const newBalance = transaction.type === 'income'
          ? parseFloat(account.balance) - parseFloat(transaction.amount)
          : parseFloat(account.balance) + parseFloat(transaction.amount)
        await updateAccount(account.id, { balance: newBalance })
      }
      
      toast.success('Transacción eliminada')
      loadData()
    } catch (err) {
      toast.error('Error al eliminar la transacción')
    }
  }

  const handleEdit = (transaction) => {
    setEditingTransaction(transaction)
    setForm({
      type: transaction.type,
      amount: transaction.amount.toString(),
      description: transaction.description || '',
      account_id: transaction.account_id,
      category_id: transaction.category_id || '',
      date: transaction.date
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({
      type: 'expense',
      amount: '',
      description: '',
      account_id: accounts[0]?.id || '',
      category_id: '',
      date: format(new Date(), 'yyyy-MM-dd')
    })
    setEditingTransaction(null)
  }

  const openNewModal = () => {
    resetForm()
    if (accounts.length > 0) {
      setForm(prev => ({ ...prev, account_id: accounts[0].id }))
    }
    setShowModal(true)
  }

  // Filter transactions
  const filteredTransactions = transactions.filter(t => {
    if (search && !t.description?.toLowerCase().includes(search.toLowerCase())) return false
    if (filterType && t.type !== filterType) return false
    if (filterAccount && t.account_id !== filterAccount) return false
    if (filterCategory && t.category_id !== filterCategory) return false
    return true
  })

  // Calculate totals
  const totalIncome = filteredTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0)
  const totalExpenses = filteredTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0)

  return (
    <div className="page">
      <style>{`
        .transactions-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          flex-wrap: wrap;
          gap: var(--space-lg);
          margin-bottom: var(--space-xl);
        }
        
        .filters-bar {
          display: flex;
          gap: var(--space-md);
          flex-wrap: wrap;
          margin-bottom: var(--space-lg);
        }
        
        .search-input {
          position: relative;
          flex: 1;
          min-width: 200px;
        }
        
        .search-input input {
          padding-left: 40px;
        }
        
        .search-input svg {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
        }
        
        .summary-cards {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: var(--space-md);
          margin-bottom: var(--space-lg);
        }
        
        @media (max-width: 768px) {
          .summary-cards { grid-template-columns: 1fr; }
        }
        
        .transaction-row {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: var(--space-md) var(--space-lg);
          border-bottom: 1px solid var(--glass-border);
          transition: background var(--transition-fast);
        }
        
        .transaction-row:hover {
          background: var(--glass-bg);
        }
        
        .transaction-row:last-child {
          border-bottom: none;
        }
        
        .transaction-icon-wrapper {
          width: 44px;
          height: 44px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        
        .transaction-details {
          flex: 1;
          min-width: 0;
        }
        
        .transaction-actions {
          display: flex;
          gap: var(--space-xs);
          opacity: 0;
          transition: opacity var(--transition-fast);
        }
        
        .transaction-row:hover .transaction-actions {
          opacity: 1;
        }
        
        .type-selector {
          display: flex;
          gap: var(--space-sm);
          margin-bottom: var(--space-lg);
        }
        
        .type-btn {
          flex: 1;
          padding: var(--space-md);
          border: 2px solid var(--glass-border);
          border-radius: var(--radius-md);
          background: transparent;
          color: var(--text-secondary);
          font-weight: 600;
          cursor: pointer;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--space-sm);
        }
        
        .type-btn:hover {
          border-color: var(--text-muted);
        }
        
        .type-btn.expense.active {
          border-color: var(--accent-coral);
          background: rgba(244, 63, 94, 0.1);
          color: var(--accent-coral);
        }
        
        .type-btn.income.active {
          border-color: var(--accent-green);
          background: rgba(16, 185, 129, 0.1);
          color: var(--accent-green);
        }
      `}</style>

      {/* Header */}
      <div className="transactions-header">
        <div>
          <h1 className="page-title">Transacciones</h1>
          <p className="page-subtitle">Gestiona tus ingresos y gastos</p>
        </div>
        <button className="btn btn-primary" onClick={openNewModal}>
          <Plus size={20} />
          Nueva Transacción
        </button>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="glass-card" style={{ padding: 'var(--space-md)' }}>
          <div className="text-sm text-muted mb-sm">Ingresos</div>
          <div className="text-lg text-success" style={{ fontWeight: 700 }}>
            +{formatAmount(totalIncome)}
          </div>
        </div>
        <div className="glass-card" style={{ padding: 'var(--space-md)' }}>
          <div className="text-sm text-muted mb-sm">Gastos</div>
          <div className="text-lg text-danger" style={{ fontWeight: 700 }}>
            -{formatAmount(totalExpenses)}
          </div>
        </div>
        <div className="glass-card" style={{ padding: 'var(--space-md)' }}>
          <div className="text-sm text-muted mb-sm">Balance</div>
          <div className="text-lg" style={{ fontWeight: 700, color: totalIncome - totalExpenses >= 0 ? 'var(--accent-green)' : 'var(--accent-coral)' }}>
            {formatAmount(totalIncome - totalExpenses)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="search-input">
          <Search size={18} />
          <input
            type="text"
            className="glass-input"
            placeholder="Buscar transacciones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <select 
          className="glass-select" 
          style={{ width: 'auto', minWidth: 120 }}
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="">Todos los tipos</option>
          <option value="income">Ingresos</option>
          <option value="expense">Gastos</option>
        </select>

        <select 
          className="glass-select" 
          style={{ width: 'auto', minWidth: 140 }}
          value={filterAccount}
          onChange={(e) => setFilterAccount(e.target.value)}
        >
          <option value="">Todas las cuentas</option>
          {accounts.map(acc => (
            <option key={acc.id} value={acc.id}>{acc.name}</option>
          ))}
        </select>

        <input
          type="date"
          className="glass-input"
          style={{ width: 'auto' }}
          value={dateRange.start}
          onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
        />
        <input
          type="date"
          className="glass-input"
          style={{ width: 'auto' }}
          value={dateRange.end}
          onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
        />
      </div>

      {/* Transactions List */}
      <div className="glass-card-static">
        {loading ? (
          <SkeletonList count={5} />
        ) : filteredTransactions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Calendar size={40} />
            </div>
            <h3 className="empty-state-title">No hay transacciones</h3>
            <p className="empty-state-text">
              {search || filterType || filterAccount 
                ? 'No se encontraron transacciones con los filtros aplicados'
                : 'Comienza agregando tu primera transacción'}
            </p>
            <button className="btn btn-primary" onClick={openNewModal}>
              <Plus size={16} /> Agregar transacción
            </button>
          </div>
        ) : (
          filteredTransactions.map(transaction => (
            <div key={transaction.id} className="transaction-row">
              <div 
                className="transaction-icon-wrapper"
                style={{ 
                  background: transaction.type === 'income' 
                    ? 'rgba(16, 185, 129, 0.15)' 
                    : 'rgba(244, 63, 94, 0.15)',
                  color: transaction.type === 'income' 
                    ? 'var(--accent-green)' 
                    : 'var(--accent-coral)'
                }}
              >
                {transaction.type === 'income' 
                  ? <ArrowUpRight size={22} /> 
                  : <ArrowDownRight size={22} />
                }
              </div>
              
              <div className="transaction-details">
                <div style={{ fontWeight: 500 }}>
                  {transaction.description || 'Sin descripción'}
                </div>
                <div className="text-sm text-muted">
                  {transaction.category?.name || 'Sin categoría'} • {transaction.account?.name} • {format(parseISO(transaction.date), 'd MMM yyyy', { locale: es })}
                </div>
              </div>

              <div 
                className={`amount ${transaction.type}`}
                style={{ fontWeight: 600, fontSize: '1.1rem' }}
              >
                {formatAmount(transaction.amount)}
              </div>

              <div className="transaction-actions">
                <button className="btn-icon" onClick={() => handleEdit(transaction)}>
                  <Edit2 size={16} />
                </button>
                <button 
                  className="btn-icon" 
                  onClick={() => handleDelete(transaction)}
                  style={{ color: 'var(--accent-coral)' }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      <Modal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)}
        title={editingTransaction ? 'Editar Transacción' : 'Nueva Transacción'}
      >
        <form onSubmit={handleSubmit}>
          {/* Type Selector */}
          <div className="type-selector">
            <button
              type="button"
              className={`type-btn expense ${form.type === 'expense' ? 'active' : ''}`}
              onClick={() => setForm(prev => ({ ...prev, type: 'expense' }))}
            >
              <ArrowDownRight size={20} />
              Gasto
            </button>
            <button
              type="button"
              className={`type-btn income ${form.type === 'income' ? 'active' : ''}`}
              onClick={() => setForm(prev => ({ ...prev, type: 'income' }))}
            >
              <ArrowUpRight size={20} />
              Ingreso
            </button>
          </div>

          <div className="form-group">
            <label>Monto *</label>
            <input
              type="number"
              className="glass-input"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm(prev => ({ ...prev, amount: e.target.value }))}
              step="0.01"
              min="0"
              required
            />
          </div>

          <div className="form-group">
            <label>Descripción</label>
            <input
              type="text"
              className="glass-input"
              placeholder="Ej: Compras del supermercado"
              value={form.description}
              onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Cuenta *</label>
              <select
                className="glass-select"
                value={form.account_id}
                onChange={(e) => setForm(prev => ({ ...prev, account_id: e.target.value }))}
                required
              >
                <option value="">Seleccionar cuenta</option>
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Categoría</label>
              <select
                className="glass-select"
                value={form.category_id}
                onChange={(e) => setForm(prev => ({ ...prev, category_id: e.target.value }))}
              >
                <option value="">Sin categoría</option>
                {categories
                  .filter(cat => cat.type === form.type || cat.type === 'both')
                  .map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Fecha</label>
            <input
              type="date"
              className="glass-input"
              value={form.date}
              onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
            />
          </div>

          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
              Cancelar
            </button>
            <button type="submit" className={`btn ${form.type === 'income' ? 'btn-success' : 'btn-danger'}`}>
              {editingTransaction ? 'Guardar Cambios' : 'Registrar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
