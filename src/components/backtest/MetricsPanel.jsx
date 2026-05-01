/**
 * components/backtest/MetricsPanel.jsx
 * Performance metrics grid (Sharpe, Sortino, CAGR, etc.)
 */
import { fmt } from '../../utils/formatters'

const DEFAULT_METRICS = [
  { name: 'Sharpe Ratio',   formula: 'E[R−Rf] / σ(R)',          target: '> 1.5',  value: 1.87,    unit: '',  pass: true,  color: 'var(--accent-cyan)'   },
  { name: 'Sortino Ratio',  formula: 'E[R−Rf] / σ_down(R)',      target: '> 2.0',  value: 2.31,    unit: '',  pass: true,  color: 'var(--accent-purple)' },
  { name: 'Calmar Ratio',   formula: 'CAGR / Max Drawdown',      target: '> 1.0',  value: 1.14,    unit: '',  pass: true,  color: 'var(--accent-gold)'   },
  { name: 'Max Drawdown',   formula: 'max(peak−trough)/peak',    target: '< 20%',  value: -11.8,   unit: '%', pass: true,  color: 'var(--signal-sell)'   },
  { name: 'Win Rate',       formula: 'Wins / Total Trades',      target: '> 50%',  value: 63.4,    unit: '%', pass: true,  color: 'var(--signal-buy)'    },
  { name: 'Profit Factor',  formula: 'Gross Profit / Gross Loss', target: '> 1.5', value: 1.82,    unit: '',  pass: true,  color: 'var(--accent-green)'  },
  { name: 'Expectancy',     formula: 'WR×AvgW − LR×AvgL',       target: '> 0',    value: '+$124', unit: '',  pass: true,  color: 'var(--signal-buy)'    },
  { name: 'CAGR',           formula: '(Final/Init)^(1/yr)−1',   target: '> 20%',  value: 34.2,    unit: '%', pass: true,  color: 'var(--accent-cyan)'   },
]

export default function MetricsPanel({ metrics = DEFAULT_METRICS }) {
  return (
    <div className="grid grid-4 gap-4">
      {metrics.map(m => (
        <div key={m.name} className="metric-card" style={{ borderTop: `2px solid ${m.color}` }}>
          <div className="metric-label">{m.name}</div>
          <div className="metric-value" style={{ color: m.color, fontSize: 'var(--text-xl)' }}>
            {typeof m.value === 'number' ? `${m.value}${m.unit}` : m.value}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-dim)', marginTop: 2, marginBottom: 4 }}>{m.formula}</div>
          <div style={{ fontSize: '10px', color: m.pass ? 'var(--signal-buy)' : 'var(--signal-sell)' }}>
            {m.pass ? '✓' : '✗'} Target: {m.target}
          </div>
        </div>
      ))}
    </div>
  )
}
