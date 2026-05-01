/**
 * components/risk/RiskRules.jsx
 * Expandable risk rules list with status icons
 */
import { useState } from 'react'
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react'

const STATUS_ICON  = { ok: CheckCircle, warning: AlertTriangle, danger: XCircle }
const STATUS_COLOR = { ok: 'var(--signal-buy)', warning: 'var(--signal-hold)', danger: 'var(--signal-sell)' }

const DEFAULT_RULES = [
  { name: 'Position Sizing',      formula: 'Kelly: f = (bp − q) / b',       desc: 'Half-Kelly applied. Never risk more than 2% per trade.',             status: 'ok',      value: '1.2%/trade' },
  { name: 'Stop Loss (ATR)',       formula: 'Entry ± (2.0 × ATR_14)',         desc: 'Dynamic stop adjusts with volatility.',                              status: 'ok',      value: 'ATR × 2.0'  },
  { name: 'Take Profit',           formula: 'Target = Entry ± (4.0 × ATR)',   desc: 'Minimum R:R of 1:2 enforced on every trade.',                        status: 'ok',      value: 'R:R ≥ 2.0'  },
  { name: 'Trailing Stop',         formula: 'Trail 1.5 × ATR @ 1R profit',   desc: 'Locks in profit once 1R in profit.',                                 status: 'ok',      value: '1R trigger'  },
  { name: 'Daily Drawdown Limit',  formula: 'Halt if daily loss > 3%',        desc: 'System pauses trading when daily limit hit.',                        status: 'ok',      value: '1.23% / 3%' },
  { name: 'Max Simultaneous',      formula: 'Max 5 positions; max 2/class',   desc: 'Prevents over-correlation and concentrated risk.',                   status: 'ok',      value: '3 / 5 used'  },
  { name: 'Volatility Breaker',    formula: 'Pause if VIX > 35 or vol > 2×', desc: 'Avoids trading in extreme market conditions.',                        status: 'ok',      value: 'Clear'       },
  { name: 'News Blackout',         formula: '±5/15 min around major events',  desc: 'Prevents news-spike slippage.',                                      status: 'warning', value: 'Event in 8m' },
]

export default function RiskRules({ rules = DEFAULT_RULES }) {
  const [activeIdx, setActiveIdx] = useState(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {rules.map((rule, i) => {
        const Icon   = STATUS_ICON[rule.status]
        const col    = STATUS_COLOR[rule.status]
        const isOpen = activeIdx === i

        return (
          <div
            key={i}
            onClick={() => setActiveIdx(isOpen ? null : i)}
            style={{
              background:   isOpen ? 'var(--bg-elevated)' : 'var(--bg-card)',
              border:       `1px solid ${isOpen ? col + '60' : 'var(--border-default)'}`,
              borderLeft:   `3px solid ${col}`,
              borderRadius: 'var(--radius-md)',
              padding:      '12px 16px',
              cursor:       'pointer',
              transition:   'all var(--transition-base)',
            }}
            onMouseEnter={e => { if (!isOpen) e.currentTarget.style.background = 'var(--bg-elevated)' }}
            onMouseLeave={e => { if (!isOpen) e.currentTarget.style.background = 'var(--bg-card)' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Icon size={13} color={col} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>{rule.name}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: col }}>{rule.value}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-muted)', marginTop: 2 }}>{rule.formula}</div>
              </div>
            </div>
            {isOpen && (
              <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                {rule.desc}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
