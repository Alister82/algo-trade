/**
 * components/dashboard/RiskMeter.jsx
 * Visual risk gauge bars panel
 */
import { fmt } from '../../utils/formatters'

function RiskGauge({ label, value, max, warning = 70, danger = 90 }) {
  const pct = Math.min((value / max) * 100, 100)
  const col = pct >= danger ? 'var(--signal-sell)'
    : pct >= warning ? 'var(--signal-hold)'
    : 'var(--accent-cyan)'

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: col, fontWeight: 600 }}>
          {value.toFixed(2)} / {max}
        </span>
      </div>
      <div style={{ height: 5, background: 'var(--bg-overlay)', borderRadius: 3 }}>
        <div style={{
          width: `${pct}%`, height: '100%',
          background: col, borderRadius: 3,
          transition: 'width 0.6s ease, background 0.3s',
        }} />
      </div>
    </div>
  )
}

export default function RiskMeter({ riskStatus = {} }) {
  const {
    daily_drawdown   = 1.23,
    max_daily_drawdown = 3,
    capital_at_risk  = 4.8,
    max_capital_risk = 10,
    positions_used   = 3,
    max_positions    = 5,
    margin_level     = 182,
    circuit_breaker  = false,
    news_blackout    = false,
    status           = 'all_clear',
  } = riskStatus

  return (
    <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 'var(--sp-4)' }}>
        Risk Monitor
      </div>

      <RiskGauge label="Daily Drawdown" value={daily_drawdown} max={max_daily_drawdown} warning={60} danger={85} />
      <RiskGauge label="Capital At Risk" value={capital_at_risk} max={max_capital_risk} warning={65} danger={85} />
      <RiskGauge label="Positions Used"  value={positions_used}  max={max_positions}    warning={70} danger={90} />
      <RiskGauge label="Margin Level"    value={margin_level}    max={300}              warning={50} danger={33} />

      <div style={{
        marginTop: 'var(--sp-4)', padding: 'var(--sp-3)',
        background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)',
        borderLeft: `3px solid ${circuit_breaker || news_blackout ? 'var(--signal-sell)' : 'var(--signal-buy)'}`,
      }}>
        <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, marginBottom: 4, color: circuit_breaker ? 'var(--signal-sell)' : 'var(--signal-buy)' }}>
          {circuit_breaker ? '⚠ Circuit Breaker Active' : '✓ All Systems Normal'}
        </div>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
          Circuit breakers: {circuit_breaker ? 'ACTIVE' : 'clear'} · News blackout: {news_blackout ? 'ACTIVE' : 'clear'}
        </div>
      </div>
    </div>
  )
}
