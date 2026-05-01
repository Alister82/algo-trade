/**
 * components/common/StatusBadge.jsx
 * Flexible status badge / pill
 */

const VARIANTS = {
  buy:       { bg: '#22C55E22', color: '#22C55E', border: '#22C55E50' },
  sell:      { bg: '#EF444422', color: '#EF4444', border: '#EF444450' },
  hold:      { bg: '#F59E0B22', color: '#F59E0B', border: '#F59E0B50' },
  live:      { bg: '#22C55E22', color: '#22C55E', border: '#22C55E50' },
  paper:     { bg: '#00D4FF22', color: '#00D4FF', border: '#00D4FF50' },
  active:    { bg: '#22C55E22', color: '#22C55E', border: '#22C55E50' },
  inactive:  { bg: '#ffffff10', color: '#6B7280', border: '#6B728030' },
  warning:   { bg: '#F59E0B22', color: '#F59E0B', border: '#F59E0B50' },
  danger:    { bg: '#EF444422', color: '#EF4444', border: '#EF444450' },
  info:      { bg: '#A259FF22', color: '#A259FF', border: '#A259FF50' },
  training:  { bg: '#A259FF22', color: '#A259FF', border: '#A259FF50' },
  filled:    { bg: '#22C55E22', color: '#22C55E', border: '#22C55E50' },
  pending:   { bg: '#F59E0B22', color: '#F59E0B', border: '#F59E0B50' },
}

export default function StatusBadge({ variant = 'info', children, dot = false, style = {} }) {
  const v = VARIANTS[variant?.toLowerCase()] ?? VARIANTS.info

  return (
    <span style={{
      display:       'inline-flex',
      alignItems:    'center',
      gap:           4,
      padding:       '2px 8px',
      borderRadius:  'var(--radius-full)',
      fontSize:      '10px',
      fontWeight:    600,
      letterSpacing: '0.4px',
      textTransform: 'uppercase',
      border:        `1px solid ${v.border}`,
      background:    v.bg,
      color:         v.color,
      whiteSpace:    'nowrap',
      ...style,
    }}>
      {dot && (
        <span style={{
          width: 5, height: 5, borderRadius: '50%',
          background: v.color,
          display: 'inline-block',
          animation: variant === 'live' || variant === 'active' ? 'pulse 2s infinite' : 'none',
        }} />
      )}
      {children}
    </span>
  )
}
