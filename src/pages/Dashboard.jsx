import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { getTransactions, getAccounts, getSavingsGoals, getBudgets } from '../lib/supabase'
import { useToast } from '../components/Toast'
import { SkeletonCard } from '../components/Loading'
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Calendar
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { format, startOfMonth, endOfMonth, subMonths, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

const COLORS = ['#8B5CF6', '#06B6D4', '#10B981', '#F43F5E', '#F59E0B', '#EC4899', '#6366F1', '#14B8A6']

export default function Dashboard() {
  const { user } = useAuth()
  const { formatAmount } = useSettings()
  const toast = useToast()
  
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    savingsProgress: 0
  })
  const [recentTransactions, setRecentTransactions] = useState([])
  const [expensesByCategory, setExpensesByCategory] = useState([])
  const [monthlyTrend, setMonthlyTrend] = useState([])
  const [goals, setGoals] = useState([])

  useEffect(() => {
    if (user) {
      loadDashboardData()
    }
  }, [user])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      const now = new Date()
      const monthStart = format(startOfMonth(now), 'yyyy-MM-dd')
      const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd')

      // Load all data in parallel
      const [accountsRes, transactionsRes, allTransactionsRes, goalsRes] = await Promise.all([
        getAccounts(user.id),
        getTransactions(user.id, { startDate: monthStart, endDate: monthEnd }),
        getTransactions(user.id, { limit: 100 }),
        getSavingsGoals(user.id)
      ])

      // Calculate total balance from accounts
      const totalBalance = accountsRes.data?.reduce((sum, acc) => sum + parseFloat(acc.balance || 0), 0) || 0

      // Calculate monthly income and expenses
      const monthlyTransactions = transactionsRes.data || []
      const monthlyIncome = monthlyTransactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0)
      const monthlyExpenses = monthlyTransactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0)

      // Calculate expenses by category
      const categoryMap = {}
      monthlyTransactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
          const name = t.category?.name || 'Sin categoría'
          categoryMap[name] = (categoryMap[name] || 0) + parseFloat(t.amount)
        })
      
      const pieData = Object.entries(categoryMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
      setExpensesByCategory(pieData)

      // Calculate monthly trend (last 6 months)
      const trendData = []
      for (let i = 5; i >= 0; i--) {
        const monthDate = subMonths(now, i)
        const start = format(startOfMonth(monthDate), 'yyyy-MM-dd')
        const end = format(endOfMonth(monthDate), 'yyyy-MM-dd')
        
        const monthTrans = (allTransactionsRes.data || []).filter(t => {
          const tDate = t.date
          return tDate >= start && tDate <= end
        })
        
        const income = monthTrans.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0)
        const expenses = monthTrans.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0)
        
        trendData.push({
          month: format(monthDate, 'MMM', { locale: es }),
          ingresos: income,
          gastos: expenses
        })
      }
      setMonthlyTrend(trendData)

      // Savings goals progress
      const userGoals = goalsRes.data || []
      const totalTarget = userGoals.reduce((sum, g) => sum + parseFloat(g.target_amount || 0), 0)
      const totalCurrent = userGoals.reduce((sum, g) => sum + parseFloat(g.current_amount || 0), 0)
      const savingsProgress = totalTarget > 0 ? (totalCurrent / totalTarget) * 100 : 0
      setGoals(userGoals.slice(0, 3))

      // Recent transactions
      setRecentTransactions((transactionsRes.data || []).slice(0, 5))

      setStats({
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        savingsProgress
      })

    } catch (err) {
      console.error('Error loading dashboard:', err)
      toast.error('Error al cargar el dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Cargando tu información financiera...</p>
        </div>
        <div className="grid grid-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <style>{`
        .page {
          animation: fadeIn 0.3s ease;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--space-lg);
          margin-bottom: var(--space-xl);
        }
        
        @media (max-width: 1200px) {
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
        }
        
        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: 1fr; }
        }
        
        .dashboard-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: var(--space-lg);
        }
        
        @media (max-width: 1200px) {
          .dashboard-grid { grid-template-columns: 1fr; }
        }
        
        .chart-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: var(--space-lg);
        }
        
        .transaction-item {
          display: flex;
          align-items: center;
          gap: var(--space-md);
          padding: var(--space-md);
          border-radius: var(--radius-md);
          transition: background var(--transition-fast);
        }
        
        .transaction-item:hover {
          background: var(--glass-bg);
        }
        
        .transaction-icon {
          width: 40px;
          height: 40px;
          border-radius: var(--radius-md);
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .transaction-info {
          flex: 1;
          min-width: 0;
        }
        
        .goal-item {
          padding: var(--space-md);
          border-radius: var(--radius-md);
          background: var(--glass-bg);
          margin-bottom: var(--space-md);
        }
        
        .goal-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: var(--space-sm);
        }
        
        .quick-actions {
          display: flex;
          gap: var(--space-md);
          margin-bottom: var(--space-xl);
        }
      `}</style>

      {/* Header */}
      <div className="page-header">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">
              <Calendar size={16} style={{ display: 'inline', marginRight: 8 }} />
              {format(new Date(), "EEEE, d 'de' MMMM yyyy", { locale: es })}
            </p>
          </div>
          <Link to="/transactions" className="btn btn-primary">
            <Plus size={20} />
            Nueva Transacción
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon primary">
            <Wallet size={24} />
          </div>
          <div className="stat-value">{formatAmount(stats.totalBalance)}</div>
          <div className="stat-label">Balance Total</div>
        </div>

        <div className="glass-card stat-card income">
          <div className="stat-icon success">
            <TrendingUp size={24} />
          </div>
          <div className="stat-value text-success">{formatAmount(stats.monthlyIncome)}</div>
          <div className="stat-label">Ingresos del Mes</div>
        </div>

        <div className="glass-card stat-card expense">
          <div className="stat-icon danger">
            <TrendingDown size={24} />
          </div>
          <div className="stat-value text-danger">{formatAmount(stats.monthlyExpenses)}</div>
          <div className="stat-label">Gastos del Mes</div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon warning">
            <Target size={24} />
          </div>
          <div className="stat-value">{stats.savingsProgress.toFixed(0)}%</div>
          <div className="stat-label">Progreso de Metas</div>
          <div className="progress-bar mt-md">
            <div 
              className="progress-fill success" 
              style={{ width: `${Math.min(stats.savingsProgress, 100)}%` }} 
            />
          </div>
        </div>
      </div>

      {/* Charts and Lists */}
      <div className="dashboard-grid">
        {/* Left Column */}
        <div>
          {/* Monthly Trend Chart */}
          <div className="glass-card-static mb-lg">
            <div className="chart-header">
              <h3>Tendencia Mensual</h3>
            </div>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={monthlyTrend}>
                  <defs>
                    <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="month" 
                    stroke="var(--text-muted)"
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    stroke="var(--text-muted)"
                    tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                  />
                  <Tooltip 
                    contentStyle={{
                      background: 'var(--glass-bg)',
                      backdropFilter: 'blur(20px)',
                      border: '1px solid var(--glass-border)',
                      borderRadius: 12,
                      boxShadow: 'var(--shadow-lg)'
                    }}
                    formatter={(value) => formatAmount(value)}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="ingresos" 
                    stroke="#10B981" 
                    strokeWidth={2}
                    fill="url(#incomeGradient)" 
                    name="Ingresos"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="gastos" 
                    stroke="#F43F5E" 
                    strokeWidth={2}
                    fill="url(#expenseGradient)" 
                    name="Gastos"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="glass-card-static">
            <div className="chart-header">
              <h3>Transacciones Recientes</h3>
              <Link to="/transactions" className="btn btn-ghost btn-sm">
                Ver todas <ArrowUpRight size={16} />
              </Link>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="empty-state">
                <p className="text-muted">No hay transacciones este mes</p>
                <Link to="/transactions" className="btn btn-primary btn-sm mt-md">
                  <Plus size={16} /> Agregar transacción
                </Link>
              </div>
            ) : (
              <div>
                {recentTransactions.map((transaction) => (
                  <div key={transaction.id} className="transaction-item">
                    <div 
                      className="transaction-icon"
                      style={{ 
                        background: transaction.type === 'income' 
                          ? 'rgba(16, 185, 129, 0.2)' 
                          : 'rgba(244, 63, 94, 0.2)',
                        color: transaction.type === 'income' 
                          ? 'var(--accent-green)' 
                          : 'var(--accent-coral)'
                      }}
                    >
                      {transaction.type === 'income' 
                        ? <ArrowUpRight size={20} /> 
                        : <ArrowDownRight size={20} />
                      }
                    </div>
                    <div className="transaction-info">
                      <div className="truncate">{transaction.description || 'Sin descripción'}</div>
                      <div className="text-sm text-muted">
                        {transaction.category?.name || 'Sin categoría'} • {format(parseISO(transaction.date), 'd MMM', { locale: es })}
                      </div>
                    </div>
                    <div className={`amount ${transaction.type}`}>
                      {formatAmount(transaction.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div>
          {/* Expenses by Category */}
          <div className="glass-card-static mb-lg">
            <h3 className="mb-lg">Gastos por Categoría</h3>
            
            {expensesByCategory.length === 0 ? (
              <div className="empty-state">
                <p className="text-muted text-sm">No hay gastos este mes</p>
              </div>
            ) : (
              <>
                <div style={{ height: 200 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expensesByCategory}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {expensesByCategory.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value) => formatAmount(value)}
                        contentStyle={{
                          background: 'var(--glass-bg)',
                          backdropFilter: 'blur(20px)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: 12
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-legend mt-md">
                  {expensesByCategory.slice(0, 4).map((item, index) => (
                    <div key={item.name} className="legend-item">
                      <div 
                        className="legend-dot" 
                        style={{ background: COLORS[index % COLORS.length] }}
                      />
                      <span className="truncate" style={{ maxWidth: 100 }}>{item.name}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Savings Goals */}
          <div className="glass-card-static">
            <div className="chart-header">
              <h3>Metas de Ahorro</h3>
              <Link to="/goals" className="btn btn-ghost btn-sm">
                Ver todas
              </Link>
            </div>

            {goals.length === 0 ? (
              <div className="empty-state">
                <p className="text-muted text-sm">No tienes metas de ahorro</p>
                <Link to="/goals" className="btn btn-secondary btn-sm mt-md">
                  <Plus size={16} /> Crear meta
                </Link>
              </div>
            ) : (
              goals.map((goal) => {
                const progress = (parseFloat(goal.current_amount) / parseFloat(goal.target_amount)) * 100
                return (
                  <div key={goal.id} className="goal-item">
                    <div className="goal-header">
                      <span className="truncate">{goal.name}</span>
                      <span className="text-sm text-muted">{progress.toFixed(0)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className={`progress-fill ${progress >= 100 ? 'success' : ''}`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-sm text-sm text-muted">
                      <span>{formatAmount(goal.current_amount)}</span>
                      <span>{formatAmount(goal.target_amount)}</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
