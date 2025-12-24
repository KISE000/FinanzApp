import { useState, useEffect } from 'react'
import { X } from 'lucide-react'

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  const [isClosing, setIsClosing] = useState(false)

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const handleClose = () => {
    setIsClosing(true)
    setTimeout(() => {
      setIsClosing(false)
      onClose()
    }, 200)
  }

  if (!isOpen) return null

  const sizeClasses = {
    sm: '400px',
    md: '500px',
    lg: '700px',
    xl: '900px'
  }

  return (
    <div 
      className="modal-overlay" 
      onClick={handleClose}
      style={{ opacity: isClosing ? 0 : 1, transition: 'opacity 0.2s ease' }}
    >
      <div 
        className="modal"
        onClick={(e) => e.stopPropagation()}
        style={{ 
          maxWidth: sizeClasses[size],
          transform: isClosing ? 'translateY(20px)' : 'translateY(0)',
          opacity: isClosing ? 0 : 1,
          transition: 'all 0.2s ease'
        }}
      >
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="btn-icon" onClick={handleClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {children}
        </div>
      </div>
    </div>
  )
}
