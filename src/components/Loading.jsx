export default function LoadingSpinner({ size = 40, fullScreen = false }) {
  if (fullScreen) {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-dark)',
        zIndex: 9999
      }}>
        <div className="spinner" style={{ width: size, height: size }} />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="spinner" style={{ width: size, height: size }} />
    </div>
  )
}

export function SkeletonCard({ height = 150 }) {
  return (
    <div 
      className="glass-card skeleton" 
      style={{ height, padding: 0 }}
    />
  )
}

export function SkeletonList({ count = 5, height = 60 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: count }).map((_, i) => (
        <div 
          key={i}
          className="skeleton" 
          style={{ height, borderRadius: 'var(--radius-md)' }}
        />
      ))}
    </div>
  )
}
