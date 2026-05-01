import { useState } from 'react'
import { Shield, CheckCircle, AlertTriangle, XCircle, Calculator } from 'lucide-react'

const RULES = [
  { name: 'Position Sizing', formula: 'Kelly: f = (bp - q) / b', desc: 'Half-Kelly applied. Never risk more than 1-2% per trade.', status: 'ok', value: '1.2% risk/trade' },
  { name: 'Stop Loss (ATR)', formula: 'Entry ± (2.0 × ATR_14)', desc: 'Dynamic stop adjusts with market volatility.', status: 'ok', value: 'ATR × 2.0' },
  { name: 'Take Profit', formula: 'Target = Entry ± (4.0 × ATR)', desc: 'Minimum R:R of 1:2 enforced on every trade.', status: 'ok', value: 'R:R ≥ 2.0' },
  { name: 'Trailing Stop', formula: 'Trail by 1.5 × ATR @ 1R profit', desc: 'Locks in profits once position is 1R in profit.', status: 'ok', value: '1R trigger' },
  { name: 'Daily Drawdown Limit', formula: 'Halt if daily loss > 3%', desc: 'System enters observe-only mode when limit hit.', status: 'ok', value: '1.23% / 3%' },
  { name: 'Max Simultaneous', formula: 'Max 5 positions; max 2/class', desc: 'Prevents over-correlation and concentrated risk.', status: 'ok', value: '3 / 5 used' },
  { name: 'Volatility Breaker', formula: 'Pause if VIX > 35 or vol > 2×avg', desc: 'Avoids trading in extreme market conditions.', status: 'ok', value: 'Clear' },
  { name: 'News Blackout', formula: '±5/15 min around major events', desc: 'Prevents news-spike slippage damage.', status: 'warning', value: 'Event in 8min' },
]

const STATUS_ICON = { ok: CheckCircle, warning: AlertTriangle, danger: XCircle }
const STATUS_COLOR = { ok: 'var(--signal-buy)', warning: 'var(--signal-hold)', danger: 'var(--signal-sell)' }

function PositionSizer() {
  const [balance, setBalance] = useState(100000)
  const [winRate, setWinRate] = useState(63)
  const [rr, setRr] = useState(2.0)
  const [atr, setAtr] = useState(2.8)
  const [entry, setEntry] = useState(186.5)

  const p = winRate / 100, q = 1 - p
  const kelly = Math.max(0, (rr * p - q) / rr)
  const halfKelly = kelly * 0.5
  const riskAmt = balance * halfKelly
  const stopDist = atr * 2
  const qty = riskAmt / stopDist
  const stopPrice = entry - stopDist
  const targetPrice = entry + (atr * 4)

  return (
    <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
        <Calculator size={16} color="var(--accent-green)" />
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Position Size Calculator</div>
      </div>
      <div className="grid grid-2 gap-4" style={{ marginBottom: 20 }}>
        {[
          { label: 'Account Balance ($)', val: balance, set: setBalance, step: 1000 },
          { label: 'Win Rate (%)', val: winRate, set: setWinRate, step: 1, min: 1, max: 99 },
          { label: 'Risk:Reward Ratio', val: rr, set: setRr, step: 0.1, min: 0.5 },
          { label: 'ATR_14 (price units)', val: atr, set: setAtr, step: 0.1, min: 0.1 },
          { label: 'Entry Price ($)', val: entry, set: setEntry, step: 0.5 },
        ].map(f => (
          <div key={f.label}>
            <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 5 }}>{f.label}</label>
            <input type="number" className="input" value={f.val} onChange={e => f.set(+e.target.value)} step={f.step} min={f.min} max={f.max} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }} />
          </div>
        ))}
      </div>
      <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: 'var(--sp-4)', borderLeft: '3px solid var(--accent-green)' }}>
        <div className="grid grid-2 gap-3">
          {[
            { label: 'Full Kelly', val: `${(kelly * 100).toFixed(2)}%` },
            { label: 'Half-Kelly (used)', val: `${(halfKelly * 100).toFixed(2)}%`, highlight: true },
            { label: 'Risk Amount', val: `$${riskAmt.toFixed(2)}` },
            { label: 'Shares / Units', val: qty.toFixed(4), highlight: true },
            { label: 'Stop Loss', val: `$${stopPrice.toFixed(2)}`, color: 'var(--signal-sell)' },
            { label: 'Take Profit', val: `$${targetPrice.toFixed(2)}`, color: 'var(--signal-buy)' },
          ].map(r => (
            <div key={r.label}>
              <div style={{ fontSize: '10px', color: 'var(--text-dim)', marginBottom: 2 }}>{r.label}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: r.highlight ? 'var(--text-md)' : 'var(--text-sm)', fontWeight: r.highlight ? 700 : 500, color: r.color ?? 'var(--text-primary)' }}>{r.val}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function RiskEngine() {
  const [activeRule, setActiveRule] = useState(null)
  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-green)' }}>⬢ RISK ENGINE</div>
        <h1 className="page-title">Risk Management Engine</h1>
        <p className="page-subtitle">No trading system survives without robust risk management. This layer separates profitable systems from blown accounts.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        <div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Risk Rules Framework</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {RULES.map((rule, i) => {
              const Icon = STATUS_ICON[rule.status]
              const col = STATUS_COLOR[rule.status]
              const isActive = activeRule === i
              return (
                <div key={i} onClick={() => setActiveRule(isActive ? null : i)}
                  style={{ background: isActive ? 'var(--bg-elevated)' : 'var(--bg-card)', border: `1px solid ${isActive ? col + '60' : 'var(--border-default)'}`, borderLeft: `3px solid ${col}`, borderRadius: 'var(--radius-md)', padding: '12px 16px', cursor: 'pointer', transition: 'all var(--transition-base)' }}
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-elevated)' }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg-card)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Icon size={13} color={col} style={{ flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>{rule.name}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: col }}>{rule.value}</span>
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)', marginTop: 2 }}>{rule.formula}</div>
                    </div>
                  </div>
                  {isActive && <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{rule.desc}</div>}
                </div>
              )
            })}
          </div>
        </div>
        <PositionSizer />
      </div>
      <div className="grid grid-4 gap-4">
        {[
          { label: 'Max Risk/Trade', val: '2.0%', color: 'var(--signal-buy)', desc: 'Kelly Criterion' },
          { label: 'Current DD', val: '1.23%', color: 'var(--signal-hold)', desc: 'Daily limit: 3%' },
          { label: 'Min R:R Ratio', val: '1:2', color: 'var(--accent-cyan)', desc: 'Enforced per trade' },
          { label: 'Volatility Regime', val: 'Normal', color: 'var(--signal-buy)', desc: 'VIX: 18.4' },
        ].map(m => (
          <div key={m.label} className="metric-card" style={{ borderTop: `2px solid ${m.color}` }}>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value" style={{ color: m.color, fontSize: 'var(--text-xl)' }}>{m.val}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{m.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
