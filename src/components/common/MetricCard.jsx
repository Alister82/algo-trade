/**
 * components/common/MetricCard.jsx
 * Reusable KPI card used across all pages
 */
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'

export default function MetricCard({
  label,
  value,
  delta,
  deltaLabel = '',
  icon: Icon,
  color = 'var(--accent-cyan)',
  prefix = '',
  suffix = '',
  mono = true,
  style = {},
}) {
  const pos = delta == null ? null : delta >= 0

  return (
    <div className="metric-card" style={{ borderTop: `2px solid ${color}`, ...style }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div className="metric-label">{label}</div>
        {Icon && <Icon size={14} color={color} style={{ opacity: 0.7 }} />}
      </div>

      <div
        className="metric-value"
        style={{ color, fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)' }}
      >
        {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
      </div>

      {pos !== null && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {pos
            ? <ArrowUpRight size={11} color="var(--signal-buy)" />
            : <ArrowDownRight size={11} color="var(--signal-sell)" />
          }
          <span className={`metric-delta ${pos ? 'positive' : 'negative'}`}>
            {pos ? '+' : ''}{typeof delta === 'number' ? delta.toFixed(2) : delta}%
            {deltaLabel && <span style={{ marginLeft: 4, fontWeight: 400 }}>{deltaLabel}</span>}
          </span>
        </div>
      )}
    </div>
  )
}
