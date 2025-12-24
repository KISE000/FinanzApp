import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Coins, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react'

export default function Login() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  
  const { signIn, signUp, resetPassword } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      if (isLogin) {
        const { error } = await signIn(email, password)
        if (error) throw error
        navigate('/')
      } else {
        const { error } = await signUp(email, password)
        if (error) throw error
        setMessage('¡Cuenta creada! Revisa tu email para confirmar.')
      }
    } catch (err) {
      setError(err.message || 'Ha ocurrido un error')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async () => {
    if (!email) {
      setError('Ingresa tu email para recuperar la contraseña')
      return
    }
    setLoading(true)
    try {
      const { error } = await resetPassword(email)
      if (error) throw error
      setMessage('Se ha enviado un link de recuperación a tu email')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: var(--space-lg);
        }
        
        .login-container {
          width: 100%;
          max-width: 420px;
        }
        
        .login-header {
          text-align: center;
          margin-bottom: var(--space-xl);
        }
        
        .login-logo {
          width: 80px;
          height: 80px;
          background: var(--gradient-primary);
          border-radius: var(--radius-xl);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto var(--space-lg);
          box-shadow: 0 8px 30px rgba(139, 92, 246, 0.4);
        }
        
        .login-title {
          font-size: 2rem;
          font-weight: 800;
          margin-bottom: var(--space-sm);
        }
        
        .login-subtitle {
          color: var(--text-secondary);
        }
        
        .login-form {
          display: flex;
          flex-direction: column;
          gap: var(--space-lg);
        }
        
        .input-group {
          position: relative;
        }
        
        .input-icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
        }
        
        .input-group .glass-input {
          padding-left: 48px;
        }
        
        .password-toggle {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 4px;
        }
        
        .password-toggle:hover {
          color: var(--text-primary);
        }
        
        .login-footer {
          text-align: center;
          margin-top: var(--space-lg);
        }
        
        .login-link {
          color: var(--primary);
          cursor: pointer;
          font-weight: 500;
        }
        
        .login-link:hover {
          text-decoration: underline;
        }
        
        .alert {
          padding: var(--space-md);
          border-radius: var(--radius-md);
          margin-bottom: var(--space-md);
        }
        
        .alert-error {
          background: rgba(244, 63, 94, 0.1);
          border: 1px solid rgba(244, 63, 94, 0.3);
          color: var(--accent-coral);
        }
        
        .alert-success {
          background: rgba(16, 185, 129, 0.1);
          border: 1px solid rgba(16, 185, 129, 0.3);
          color: var(--accent-green);
        }
        
        .forgot-password {
          text-align: right;
          margin-top: calc(var(--space-sm) * -1);
        }
      `}</style>

      <div className="login-container">
        <div className="login-header">
          <div className="login-logo">
            <Coins size={40} color="white" />
          </div>
          <h1 className="login-title text-gradient">FinanzApp</h1>
          <p className="login-subtitle">
            {isLogin ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}
          </p>
        </div>

        <div className="glass-card-static">
          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="input-group">
              <Mail size={20} className="input-icon" />
              <input
                type="email"
                className="glass-input"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="input-group">
              <Lock size={20} className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                className="glass-input"
                placeholder="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                style={{ paddingRight: 48 }}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {isLogin && (
              <div className="forgot-password">
                <span className="login-link text-sm" onClick={handleResetPassword}>
                  ¿Olvidaste tu contraseña?
                </span>
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-primary btn-lg btn-block"
              disabled={loading}
            >
              {loading ? (
                <span className="spinner" style={{ width: 20, height: 20 }} />
              ) : (
                <>
                  {isLogin ? 'Iniciar Sesión' : 'Crear Cuenta'}
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <div className="login-footer">
            <span className="text-secondary">
              {isLogin ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}
            </span>{' '}
            <span 
              className="login-link"
              onClick={() => {
                setIsLogin(!isLogin)
                setError('')
                setMessage('')
              }}
            >
              {isLogin ? 'Regístrate' : 'Inicia sesión'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
