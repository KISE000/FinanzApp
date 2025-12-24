import { createContext, useContext, useState, useEffect } from 'react'
import { useAuth } from './AuthContext'
import { getUserSettings, upsertUserSettings } from '../lib/supabase'

const SettingsContext = createContext({})

export const useSettings = () => {
  const context = useContext(SettingsContext)
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider')
  }
  return context
}

// Available currencies
export const CURRENCIES = {
  CRC: { code: 'CRC', symbol: '₡', name: 'Colón Costarricense', locale: 'es-CR' },
  USD: { code: 'USD', symbol: '$', name: 'Dólar Estadounidense', locale: 'en-US' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  MXN: { code: 'MXN', symbol: '$', name: 'Peso Mexicano', locale: 'es-MX' },
  COP: { code: 'COP', symbol: '$', name: 'Peso Colombiano', locale: 'es-CO' },
  ARS: { code: 'ARS', symbol: '$', name: 'Peso Argentino', locale: 'es-AR' },
  PEN: { code: 'PEN', symbol: 'S/', name: 'Sol Peruano', locale: 'es-PE' },
  CLP: { code: 'CLP', symbol: '$', name: 'Peso Chileno', locale: 'es-CL' },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Real Brasileño', locale: 'pt-BR' },
  GTQ: { code: 'GTQ', symbol: 'Q', name: 'Quetzal Guatemalteco', locale: 'es-GT' }
}

// Default settings
const DEFAULT_SETTINGS = {
  currency: 'CRC',
  theme: 'dark',
  language: 'es',
  dateFormat: 'dd/MM/yyyy',
  numberFormat: 'es-CR'
}

export const SettingsProvider = ({ children }) => {
  const { user } = useAuth()
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  // Load settings from database when user logs in
  useEffect(() => {
    const loadSettings = async () => {
      if (user) {
        try {
          const { data } = await getUserSettings(user.id)
          if (data) {
            setSettings({ ...DEFAULT_SETTINGS, ...data.settings })
          }
        } catch (err) {
          console.error('Error loading settings:', err)
        }
      } else {
        // Load from localStorage for non-authenticated users
        const savedSettings = localStorage.getItem('finanzapp_settings')
        if (savedSettings) {
          setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(savedSettings) })
        }
      }
      setLoading(false)
    }

    loadSettings()
  }, [user])

  // Save settings
  const updateSettings = async (newSettings) => {
    const updatedSettings = { ...settings, ...newSettings }
    setSettings(updatedSettings)

    if (user) {
      // Save to database
      await upsertUserSettings({
        user_id: user.id,
        settings: updatedSettings
      })
    } else {
      // Save to localStorage
      localStorage.setItem('finanzapp_settings', JSON.stringify(updatedSettings))
    }
  }

  // Get current currency info
  const getCurrency = () => {
    return CURRENCIES[settings.currency] || CURRENCIES.CRC
  }

  // Format amount according to currency
  const formatAmount = (amount, currencyCode = null) => {
    const currency = currencyCode ? CURRENCIES[currencyCode] : getCurrency()
    
    try {
      return new Intl.NumberFormat(currency.locale, {
        style: 'currency',
        currency: currency.code,
        minimumFractionDigits: currency.code === 'CRC' ? 0 : 2,
        maximumFractionDigits: 2
      }).format(amount)
    } catch {
      return `${currency.symbol}${amount.toLocaleString()}`
    }
  }

  // Toggle theme
  const toggleTheme = () => {
    const newTheme = settings.theme === 'dark' ? 'light' : 'dark'
    updateSettings({ theme: newTheme })
    document.documentElement.setAttribute('data-theme', newTheme)
  }

  // Apply theme on load
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme)
  }, [settings.theme])

  const value = {
    settings,
    loading,
    updateSettings,
    getCurrency,
    formatAmount,
    toggleTheme,
    currencies: CURRENCIES
  }

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  )
}

export default SettingsContext
