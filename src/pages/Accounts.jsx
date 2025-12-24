import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { getAccounts, createAccount, updateAccount, deleteAccount } from '../lib/supabase'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import { SkeletonCard } from '../components/Loading'
import {
  Plus,
  Wallet,
  CreditCard,
  Landmark,
  PiggyBank,
  Banknote,
  Edit2,
  Trash2,
  TrendingUp,
  TrendingDown
} from 'lucide-react'

const ACCOUNT_TYPES = [
  { value: 'cash', label: 'Efectivo', icon: Banknote, color: '#10B981' },
  { value: 'bank', label: 'Cuenta Bancaria', icon: Landmark, color: '#06B6D4' },
  { value: 'credit', label: 'Tarjeta de Crédito', icon: CreditCard, color: '#F43F5E' },
  { value: 'savings', label: 'Ahorros', icon: PiggyBank, color: '#8B5CF6' },
  { value: 'investment', label: 'Inversiones', icon: TrendingUp, color: '#F59E0B' }
]

export default function Accounts() {
  const { user } = useAuth()
  const { formatAmount, getCurrency } = useSettings()
  const toast = useToast()

  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingAccount, setEditingAccount] = useState(null)
  
  const [form, setForm] = useState({
    name: '',
    type: 'bank',
    balance: '',
    currency: 'CRC'
  })

  useEffect(() => {
    if (user) loadAccounts()
  }, [user])

  const loadAccounts = async () => {
    setLoading(true)
    try {
      const { data } = await getAccounts(user.id)
      setAccounts(data || [])
    } catch (err) {
      toast.error('Error al cargar las cuentas')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!form.name) {
      toast.error('El nombre es requerido')
      return
    }

    try {
      const accountData = {
        user_id: user.id,
        name: form.name,
        type: form.type,
        balance: parseFloat(form.balance) || 0,
        currency: form.currency
      }

      if (editingAccount) {
        await updateAccount(editingAccount.id, accountData)
        toast.success('Cuenta actualizada')
      } else {
        await createAccount(accountData)
        toast.success('Cuenta creada')
      }

      setShowModal(false)
      resetForm()
      loadAccounts()
    } catch (err) {
      toast.error('Error al guardar la cuenta')
    }
  }

  const handleDelete = async (account) => {
    if (!confirm(`¿Eliminar la cuenta "${account.name}"? Se eliminarán también todas sus transacciones.`)) return

    try {
      await deleteAccount(account.id)
      toast.success('Cuenta eliminada')
      loadAccounts()
    } catch (err) {
      toast.error('Error al eliminar la cuenta')
    }
  }

  const handleEdit = (account) => {
    setEditingAccount(account)
    setForm({
      name: account.name,
      type: account.type,
      balance: account.balance.toString(),
      currency: account.currency || 'CRC'
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({
      name: '',
      type: 'bank',
      balance: '',
      currency: getCurrency().code
    })
    setEditingAccount(null)
  }

  const openNewModal = () => {
    resetForm()
    setShowModal(true)
  }

  // Calculate totals
  const totalBalance = accounts.reduce((sum, acc) => {
    if (acc.type === 'credit') {
      return sum - parseFloat(acc.balance || 0) // Credit is debt
    }
    return sum + parseFloat(acc.balance || 0)
  }, 0)

  const getAccountTypeInfo = (type) => {
    return ACCOUNT_TYPES.find(t => t.value === type) || ACCOUNT_TYPES[0]
  }

  return (
    <div className="page">
      <style>{`
        .accounts-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: var(--space-lg);
          margin-bottom: var(--space-xl);
        }
        
        .total-card {
          text-align: center;
          padding: var(--space-xl);
          margin-bottom: var(--space-xl);
        }
        
        .total-label {
          font-size: 0.875rem;
          color: var(--text-secondary);
          margin-bottom: var(--space-sm);
        }
        
        .total-amount {
          font-size: 2.5rem;
          font-weight: 800;
        }
        
        .accounts-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: var(--space-lg);
        }
        
        .account-card {
          position: relative;
          overflow: hidden;
        }
        
        .account-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
        }
        
        .account-header {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          margin-bottom: var(--space-lg);
        }
        
        .account-icon {
          width: 48px;
          height: 48px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .account-info h3 {
          font-size: 1.1rem;
          margin-bottom: 2px;
        }
        
        .account-balance {
          font-size: 1.75rem;
          font-weight: 700;
          margin-bottom: var(--space-md);
        }
        
        .account-actions {
          display: flex;
          justify-content: flex-end;
          gap: var(--space-sm);
          padding-top: var(--space-md);
          border-top: 1px solid var(--glass-border);
        }
        
        .type-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: var(--space-sm);
          margin-bottom: var(--space-lg);
        }
        
        @media (max-width: 600px) {
          .type-grid { grid-template-columns: repeat(3, 1fr); }
        }
        
        .type-option {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--space-xs);
          padding: var(--space-md);
          border: 2px solid var(--glass-border);
          border-radius: var(--radius-md);
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all var(--transition-fast);
          font-size: 0.75rem;
        }
        
        .type-option:hover {
          border-color: var(--primary);
          color: var(--text-primary);
        }
        
        .type-option.active {
          border-color: var(--primary);
          background: rgba(139, 92, 246, 0.1);
          color: var(--primary);
        }
      `}</style>

      {/* Header */}
      <div className="accounts-header">
        <div>
          <h1 className="page-title">Cuentas</h1>
          <p className="page-subtitle">Administra tus cuentas y balances</p>
        </div>
        <button className="btn btn-primary" onClick={openNewModal}>
          <Plus size={20} />
          Nueva Cuenta
        </button>
      </div>

      {/* Total Balance */}
      <div className="glass-card-static total-card">
        <div className="total-label">Balance Total</div>
        <div 
          className="total-amount"
          style={{ color: totalBalance >= 0 ? 'var(--accent-green)' : 'var(--accent-coral)' }}
        >
          {formatAmount(totalBalance)}
        </div>
      </div>

      {/* Accounts Grid */}
      {loading ? (
        <div className="accounts-grid">
          <SkeletonCard height={200} />
          <SkeletonCard height={200} />
          <SkeletonCard height={200} />
        </div>
      ) : accounts.length === 0 ? (
        <div className="glass-card-static">
          <div className="empty-state">
            <div className="empty-state-icon">
              <Wallet size={40} />
            </div>
            <h3 className="empty-state-title">No tienes cuentas</h3>
            <p className="empty-state-text">Crea tu primera cuenta para comenzar a registrar tus finanzas</p>
            <button className="btn btn-primary" onClick={openNewModal}>
              <Plus size={16} /> Crear cuenta
            </button>
          </div>
        </div>
      ) : (
        <div className="accounts-grid">
          {accounts.map(account => {
            const typeInfo = getAccountTypeInfo(account.type)
            const IconComponent = typeInfo.icon
            const isNegative = account.type === 'credit' || parseFloat(account.balance) < 0
            
            return (
              <div 
                key={account.id} 
                className="glass-card account-card"
                style={{ '--card-color': typeInfo.color }}
              >
                <div 
                  style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    right: 0, 
                    height: 4, 
                    background: typeInfo.color 
                  }} 
                />
                
                <div className="account-header">
                  <div 
                    className="account-icon"
                    style={{ 
                      background: `${typeInfo.color}20`,
                      color: typeInfo.color
                    }}
                  >
                    <IconComponent size={24} />
                  </div>
                  <div className="account-info">
                    <h3>{account.name}</h3>
                    <span className="text-sm text-muted">{typeInfo.label}</span>
                  </div>
                </div>

                <div 
                  className="account-balance"
                  style={{ 
                    color: isNegative ? 'var(--accent-coral)' : 'var(--text-primary)' 
                  }}
                >
                  {account.type === 'credit' ? '-' : ''}{formatAmount(Math.abs(account.balance), account.currency)}
                </div>

                <div className="account-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(account)}>
                    <Edit2 size={16} /> Editar
                  </button>
                  <button 
                    className="btn btn-ghost btn-sm" 
                    onClick={() => handleDelete(account)}
                    style={{ color: 'var(--accent-coral)' }}
                  >
                    <Trash2 size={16} /> Eliminar
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingAccount ? 'Editar Cuenta' : 'Nueva Cuenta'}
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Tipo de Cuenta</label>
            <div className="type-grid">
              {ACCOUNT_TYPES.map(type => {
                const IconComponent = type.icon
                return (
                  <button
                    key={type.value}
                    type="button"
                    className={`type-option ${form.type === type.value ? 'active' : ''}`}
                    onClick={() => setForm(prev => ({ ...prev, type: type.value }))}
                  >
                    <IconComponent size={20} />
                    {type.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="form-group">
            <label>Nombre de la Cuenta *</label>
            <input
              type="text"
              className="glass-input"
              placeholder="Ej: Banco Nacional, Efectivo, Visa..."
              value={form.name}
              onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label>Balance Inicial</label>
            <input
              type="number"
              className="glass-input"
              placeholder="0.00"
              value={form.balance}
              onChange={(e) => setForm(prev => ({ ...prev, balance: e.target.value }))}
              step="0.01"
            />
            {form.type === 'credit' && (
              <span className="text-sm text-muted mt-sm" style={{ display: 'block' }}>
                Para tarjetas de crédito, ingresa el saldo pendiente
              </span>
            )}
          </div>

          <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: 'var(--space-lg)' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              {editingAccount ? 'Guardar Cambios' : 'Crear Cuenta'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
