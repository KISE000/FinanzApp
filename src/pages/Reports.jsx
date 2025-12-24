import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { getTransactions, getCategories } from '../lib/supabase'
import { SkeletonCard } from '../components/Loading'
import { BarChart3, TrendingUp, TrendingDown, Calendar, Download } from 'lucide-react'
import { format, startOfMonth, endOfMonth, subMonths, parseISO, startOfYear, endOfYear } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
  ResponsiveContainer, XAxis, YAxis, Tooltip, Legend
} from 'recharts'

const COLORS = ['#8B5CF6', '#06B6D4', '#10B981', '#F43F5E', '#F59E0B', '#EC4899', '#6366F1', '#14B8A6', '#84CC16', '#EF4444']

export default function Reports() {
  const { user } = useAuth()
  const { formatAmount } = useSettings()

  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('month')
  const [monthlyData, setMonthlyData] = useState([])
  const [categoryData, setCategoryData] = useState([])
  const [incomeCategories, setIncomeCategories] = useState([])
  const [totals, setTotals] = useState({ income: 0, expenses: 0, balance: 0 })

  useEffect(() => {
    if (user) loadReports()
  }, [user, period])

  const getDateRange = () => {
    const now = new Date()
    switch (period) {
      case 'month':
        return { start: format(startOfMonth(now), 'yyyy-MM-dd'), end: format(endOfMonth(now), 'yyyy-MM-dd') }
      case 'quarter':
        return { start: format(subMonths(startOfMonth(now), 2), 'yyyy-MM-dd'), end: format(endOfMonth(now), 'yyyy-MM-dd') }
      case 'year':
        return { start: format(startOfYear(now), 'yyyy-MM-dd'), end: format(endOfYear(now), 'yyyy-MM-dd') }
      default:
        return { start: format(startOfMonth(now), 'yyyy-MM-dd'), end: format(endOfMonth(now), 'yyyy-MM-dd') }
    }
  }

  const loadReports = async () => {
    setLoading(true)
    try {
      const now = new Date()
      
      // Get last 12 months of data for trend
      const yearStart = format(subMonths(startOfMonth(now), 11), 'yyyy-MM-dd')
      const { data: allTransactions } = await getTransactions(user.id, { startDate: yearStart })
      
      // Monthly trend data
      const monthlyMap = {}
      for (let i = 11; i >= 0; i--) {
        const monthDate = subMonths(now, i)
        const key = format(monthDate, 'yyyy-MM')
        monthlyMap[key] = { 
          month: format(monthDate, 'MMM', { locale: es }), 
          ingresos: 0, 
          gastos: 0 
        }
      }

      ;(allTransactions || []).forEach(t => {
        const key = t.date.substring(0, 7)
        if (monthlyMap[key]) {
          if (t.type === 'income') monthlyMap[key].ingresos += parseFloat(t.amount)
          else monthlyMap[key].gastos += parseFloat(t.amount)
        }
      })
      setMonthlyData(Object.values(monthlyMap))

      // Get transactions for selected period
      const { start, end } = getDateRange()
      const periodTransactions = (allTransactions || []).filter(t => t.date >= start && t.date <= end)

      // Calculate totals
      const income = periodTransactions.filter(t => t.type === 'income').reduce((s, t) => s + parseFloat(t.amount), 0)
      const expenses = periodTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + parseFloat(t.amount), 0)
      setTotals({ income, expenses, balance: income - expenses })

      // Expenses by category
      const expenseMap = {}
      periodTransactions.filter(t => t.type === 'expense').forEach(t => {
        const cat = t.category?.name || 'Sin categoría'
        expenseMap[cat] = (expenseMap[cat] || 0) + parseFloat(t.amount)
      })
      setCategoryData(Object.entries(expenseMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value))

      // Income by category
      const incomeMap = {}
      periodTransactions.filter(t => t.type === 'income').forEach(t => {
        const cat = t.category?.name || 'Sin categoría'
        incomeMap[cat] = (incomeMap[cat] || 0) + parseFloat(t.amount)
      })
      setIncomeCategories(Object.entries(incomeMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value))

    } catch (err) {
      console.error('Error loading reports:', err)
    } finally {
      setLoading(false)
    }
  }

  const periodLabels = { month: 'Este Mes', quarter: 'Últimos 3 Meses', year: 'Este Año' }

  return (
    <div className="page">
      <style>{`
        .reports-header { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: var(--space-lg); margin-bottom: var(--space-xl); }
        .period-tabs { display: flex; gap: var(--space-sm); background: var(--glass-bg); padding: var(--space-xs); border-radius: var(--radius-md); }
        .period-tab { padding: var(--space-sm) var(--space-lg); border: none; background: transparent; color: var(--text-secondary); border-radius: var(--radius-sm); cursor: pointer; font-weight: 500; transition: all var(--transition-fast); }
        .period-tab:hover { color: var(--text-primary); }
        .period-tab.active { background: var(--primary); color: white; }
        .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-lg); margin-bottom: var(--space-xl); }
        @media (max-width: 768px) { .summary-grid { grid-template-columns: 1fr; } }
        .charts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-lg); }
        @media (max-width: 1200px) { .charts-grid { grid-template-columns: 1fr; } }
        .category-list { margin-top: var(--space-lg); }
        .category-item { display: flex; align-items: center; gap: var(--space-md); padding: var(--space-sm) 0; }
        .category-bar { height: 8px; border-radius: var(--radius-full); }
      `}</style>

      <div className="reports-header">
        <div>
          <h1 className="page-title">Reportes</h1>
          <p className="page-subtitle">Analiza tus finanzas en detalle</p>
        </div>
        <div className="period-tabs">
          {['month', 'quarter', 'year'].map(p => (
            <button key={p} className={`period-tab ${period === p ? 'active' : ''}`} onClick={() => setPeriod(p)}>
              {periodLabels[p]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="summary-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="summary-grid">
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <TrendingUp size={24} color="var(--accent-green)" style={{ marginBottom: 'var(--space-sm)' }} />
              <div className="text-muted text-sm">Ingresos</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--accent-green)' }}>{formatAmount(totals.income)}</div>
            </div>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <TrendingDown size={24} color="var(--accent-coral)" style={{ marginBottom: 'var(--space-sm)' }} />
              <div className="text-muted text-sm">Gastos</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--accent-coral)' }}>{formatAmount(totals.expenses)}</div>
            </div>
            <div className="glass-card" style={{ textAlign: 'center' }}>
              <BarChart3 size={24} color="var(--primary)" style={{ marginBottom: 'var(--space-sm)' }} />
              <div className="text-muted text-sm">Balance</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: totals.balance >= 0 ? 'var(--accent-green)' : 'var(--accent-coral)' }}>{formatAmount(totals.balance)}</div>
            </div>
          </div>

          {/* Monthly Trend */}
          <div className="glass-card-static mb-lg">
            <h3 className="mb-lg">Tendencia Anual</h3>
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <XAxis dataKey="month" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: 'var(--glass-bg)', backdropFilter: 'blur(20px)', border: '1px solid var(--glass-border)', borderRadius: 12 }} formatter={(value) => formatAmount(value)} />
                  <Legend />
                  <Bar dataKey="ingresos" fill="#10B981" radius={[4, 4, 0, 0]} name="Ingresos" />
                  <Bar dataKey="gastos" fill="#F43F5E" radius={[4, 4, 0, 0]} name="Gastos" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Charts */}
          <div className="charts-grid">
            <div className="glass-card-static">
              <h3 className="mb-lg">Gastos por Categoría</h3>
              {categoryData.length === 0 ? (
                <div className="empty-state"><p className="text-muted">Sin gastos en este período</p></div>
              ) : (
                <>
                  <div style={{ height: 250 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value">
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatAmount(value)} contentStyle={{ background: 'var(--glass-bg)', backdropFilter: 'blur(20px)', border: '1px solid var(--glass-border)', borderRadius: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="category-list">
                    {categoryData.slice(0, 5).map((cat, i) => (
                      <div key={cat.name} className="category-item">
                        <div className="category-bar" style={{ width: 12, height: 12, background: COLORS[i % COLORS.length], borderRadius: '50%' }} />
                        <span className="flex-1 truncate">{cat.name}</span>
                        <span style={{ fontWeight: 600 }}>{formatAmount(cat.value)}</span>
                        <span className="text-muted text-sm" style={{ minWidth: 50, textAlign: 'right' }}>{((cat.value / totals.expenses) * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="glass-card-static">
              <h3 className="mb-lg">Ingresos por Categoría</h3>
              {incomeCategories.length === 0 ? (
                <div className="empty-state"><p className="text-muted">Sin ingresos en este período</p></div>
              ) : (
                <>
                  <div style={{ height: 250 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={incomeCategories} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value">
                          {incomeCategories.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[(index + 5) % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatAmount(value)} contentStyle={{ background: 'var(--glass-bg)', backdropFilter: 'blur(20px)', border: '1px solid var(--glass-border)', borderRadius: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="category-list">
                    {incomeCategories.slice(0, 5).map((cat, i) => (
                      <div key={cat.name} className="category-item">
                        <div className="category-bar" style={{ width: 12, height: 12, background: COLORS[(i + 5) % COLORS.length], borderRadius: '50%' }} />
                        <span className="flex-1 truncate">{cat.name}</span>
                        <span style={{ fontWeight: 600 }}>{formatAmount(cat.value)}</span>
                        <span className="text-muted text-sm" style={{ minWidth: 50, textAlign: 'right' }}>{((cat.value / totals.income) * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
