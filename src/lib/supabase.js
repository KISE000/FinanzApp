import { createClient } from '@supabase/supabase-js'

// Supabase configuration
// You need to replace these with your own Supabase project credentials
// Get them from: https://supabase.com/dashboard/project/YOUR_PROJECT/settings/api
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Check if Supabase is configured
export const isSupabaseConfigured = supabaseUrl && supabaseAnonKey && 
  supabaseUrl !== 'YOUR_SUPABASE_URL' && 
  supabaseUrl.startsWith('http')

// Create a mock client for development without Supabase
const createMockClient = () => ({
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signInWithPassword: async () => ({ data: null, error: { message: 'Supabase no configurado. Ve a Configuración para más información.' } }),
    signUp: async () => ({ data: null, error: { message: 'Supabase no configurado. Ve a Configuración para más información.' } }),
    signOut: async () => ({ error: null }),
    resetPasswordForEmail: async () => ({ data: null, error: { message: 'Supabase no configurado.' } }),
    updateUser: async () => ({ data: null, error: { message: 'Supabase no configurado.' } })
  },
  from: () => ({
    select: () => ({ eq: () => ({ order: () => ({ data: [], error: null }), data: [], error: null, single: () => ({ data: null, error: null }) }), data: [], error: null }),
    insert: () => ({ select: () => ({ single: () => ({ data: null, error: { message: 'Supabase no configurado.' } }) }) }),
    update: () => ({ eq: () => ({ select: () => ({ single: () => ({ data: null, error: { message: 'Supabase no configurado.' } }) }) }) }),
    delete: () => ({ eq: () => ({ error: { message: 'Supabase no configurado.' } }) }),
    upsert: () => ({ select: () => ({ single: () => ({ data: null, error: null }) }) })
  })
})

// Use real client if configured, mock otherwise
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : createMockClient()

// Database helpers

// Accounts
export const getAccounts = async (userId) => {
  if (!isSupabaseConfigured) return { data: [], error: null }
  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  return { data, error }
}

export const createAccount = async (account) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('accounts')
    .insert([account])
    .select()
    .single()
  return { data, error }
}

export const updateAccount = async (id, updates) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('accounts')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

export const deleteAccount = async (id) => {
  if (!isSupabaseConfigured) return { error: { message: 'Supabase no configurado' } }
  const { error } = await supabase
    .from('accounts')
    .delete()
    .eq('id', id)
  return { error }
}

// Categories
export const getCategories = async (userId) => {
  if (!isSupabaseConfigured) return { data: [], error: null }
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('name')
  return { data, error }
}

export const createCategory = async (category) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('categories')
    .insert([category])
    .select()
    .single()
  return { data, error }
}

export const deleteCategory = async (id) => {
  if (!isSupabaseConfigured) return { error: { message: 'Supabase no configurado' } }
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)
  return { error }
}

// Transactions
export const getTransactions = async (userId, filters = {}) => {
  if (!isSupabaseConfigured) return { data: [], error: null }
  let query = supabase
    .from('transactions')
    .select(`
      *,
      account:accounts(id, name, type),
      category:categories(id, name, icon, color)
    `)
    .eq('user_id', userId)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters.startDate) {
    query = query.gte('date', filters.startDate)
  }
  if (filters.endDate) {
    query = query.lte('date', filters.endDate)
  }
  if (filters.type) {
    query = query.eq('type', filters.type)
  }
  if (filters.accountId) {
    query = query.eq('account_id', filters.accountId)
  }
  if (filters.categoryId) {
    query = query.eq('category_id', filters.categoryId)
  }
  if (filters.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query
  return { data, error }
}

export const createTransaction = async (transaction) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('transactions')
    .insert([transaction])
    .select()
    .single()
  return { data, error }
}

export const updateTransaction = async (id, updates) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('transactions')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

export const deleteTransaction = async (id) => {
  if (!isSupabaseConfigured) return { error: { message: 'Supabase no configurado' } }
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
  return { error }
}

// Budgets
export const getBudgets = async (userId) => {
  if (!isSupabaseConfigured) return { data: [], error: null }
  const { data, error } = await supabase
    .from('budgets')
    .select(`
      *,
      category:categories(id, name, icon, color)
    `)
    .eq('user_id', userId)
  return { data, error }
}

export const createBudget = async (budget) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('budgets')
    .insert([budget])
    .select()
    .single()
  return { data, error }
}

export const updateBudget = async (id, updates) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('budgets')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

export const deleteBudget = async (id) => {
  if (!isSupabaseConfigured) return { error: { message: 'Supabase no configurado' } }
  const { error } = await supabase
    .from('budgets')
    .delete()
    .eq('id', id)
  return { error }
}

// Savings Goals
export const getSavingsGoals = async (userId) => {
  if (!isSupabaseConfigured) return { data: [], error: null }
  const { data, error } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('user_id', userId)
    .order('deadline')
  return { data, error }
}

export const createSavingsGoal = async (goal) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('savings_goals')
    .insert([goal])
    .select()
    .single()
  return { data, error }
}

export const updateSavingsGoal = async (id, updates) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('savings_goals')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

export const deleteSavingsGoal = async (id) => {
  if (!isSupabaseConfigured) return { error: { message: 'Supabase no configurado' } }
  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
  return { error }
}

// Payment Reminders
export const getPaymentReminders = async (userId) => {
  if (!isSupabaseConfigured) return { data: [], error: null }
  const { data, error } = await supabase
    .from('payment_reminders')
    .select('*')
    .eq('user_id', userId)
    .order('due_date')
  return { data, error }
}

export const createPaymentReminder = async (reminder) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('payment_reminders')
    .insert([reminder])
    .select()
    .single()
  return { data, error }
}

export const updatePaymentReminder = async (id, updates) => {
  if (!isSupabaseConfigured) return { data: null, error: { message: 'Supabase no configurado' } }
  const { data, error } = await supabase
    .from('payment_reminders')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  return { data, error }
}

export const deletePaymentReminder = async (id) => {
  if (!isSupabaseConfigured) return { error: { message: 'Supabase no configurado' } }
  const { error } = await supabase
    .from('payment_reminders')
    .delete()
    .eq('id', id)
  return { error }
}

// User Settings
export const getUserSettings = async (userId) => {
  if (!isSupabaseConfigured) return { data: null, error: null }
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .single()
  return { data, error }
}

export const upsertUserSettings = async (settings) => {
  if (!isSupabaseConfigured) return { data: null, error: null }
  const { data, error } = await supabase
    .from('user_settings')
    .upsert([settings])
    .select()
    .single()
  return { data, error }
}

// Dashboard Stats
export const getDashboardStats = async (userId, startDate, endDate) => {
  const { data: transactions } = await getTransactions(userId, { startDate, endDate })
  
  if (!transactions) return null

  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0)
  
  const totalExpenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0)
  
  const balance = totalIncome - totalExpenses

  const expensesByCategory = transactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      const categoryName = t.category?.name || 'Sin categoría'
      acc[categoryName] = (acc[categoryName] || 0) + parseFloat(t.amount)
      return acc
    }, {})

  return {
    totalIncome,
    totalExpenses,
    balance,
    expensesByCategory,
    transactionCount: transactions.length
  }
}
