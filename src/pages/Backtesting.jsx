import { useState } from 'react'
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'
import { generateEquityCurve } from '../utils/mockData'
import { Play, RefreshCw, Download } from 'lucide-react'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4, fontSize: '10px' }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ color: p.color }}>{p.name}: <strong>{typeof p.value === 'number' ? p.value.toLocaleString() : p.value}</strong></div>)}
    </div>
  )
}

const METRICS = [
  { name: 'Sharpe Ratio', formula: 'E[R-Rf] / σ(R)', target: '> 1.5', value: '1.87', color: 'var(--accent-cyan)', pass: true },
  { name: 'Sortino Ratio', formula: 'E[R-Rf] / σ_down(R)', target: '> 2.0', value: '2.31', color: 'var(--accent-purple)', pass: true },
  { name: 'Calmar Ratio', formula: 'CAGR / Max Drawdown', target: '> 1.0', value: '1.14', color: 'var(--accent-gold)', pass: true },
  { name: 'Max Drawdown', formula: 'max(peak−trough)/peak', target: '< 20%', value: '-11.8%', color: 'var(--signal-sell)', pass: true },
  { name: 'Win Rate', formula: 'Wins / Total Trades', target: '> 50%', value: '63.4%', color: 'var(--signal-buy)', pass: true },
  { name: 'Profit Factor', formula: 'Gross Profit / Gross Loss', target: '> 1.5', value: '1.82', color: 'var(--accent-green)', pass: true },
  { name: 'Expectancy', formula: '(WR×AvgWin)−(LR×AvgLoss)', target: '> 0', value: '+$124.30', color: 'var(--signal-buy)', pass: true },
  { name: 'CAGR', formula: '(Final/Initial)^(1/yr)−1', target: '> 20%', value: '34.2%', color: 'var(--accent-cyan)', pass: true },
]

export default function Backtesting() {
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(true)
  const [equityData] = useState(() => generateEquityCurve(180, 100000))

  const handleRun = () => {
    setRunning(true)
    setDone(false)
    setTimeout(() => { setRunning(false); setDone(true) }, 3200)
  }

  const wfWindows = Array.from({ length: 8 }, (_, i) => ({
    window: `W${i + 1}`,
    sharpe: +(1.2 + Math.random() * 1.2).toFixed(2),
    cagr: +(18 + Math.random() * 28).toFixed(1),
    maxDD: +(-(5 + Math.random() * 18)).toFixed(1),
  }))

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-red)' }}>◉ BACKTESTING</div>
        <h1 className="page-title">Backtesting & Walk-Forward Analysis</h1>
        <p className="page-subtitle">Walk-forward optimization prevents overfitting — the #1 mistake in algorithmic trading research. Train on N months, test on M months, roll forward.</p>
      </div>

      {/* Config + run */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>Walk-Forward Configuration</div>
        <div className="grid grid-4 gap-4" style={{ marginBottom: 16 }}>
          {[
            { label: 'Symbol', type: 'select', options: ['AAPL', 'TSLA', 'SPY', 'EUR/USD'], default: 'AAPL' },
            { label: 'Train Window', type: 'select', options: ['12 months', '24 months', '36 months'], default: '36 months' },
            { label: 'Test Window', type: 'select', options: ['3 months', '6 months', '12 months'], default: '6 months' },
            { label: 'Start Date', type: 'date', default: '2019-01-01' },
          ].map(f => (
            <div key={f.label}>
              <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 5 }}>{f.label}</label>
              {f.type === 'select'
                ? <select className="input select" defaultValue={f.default} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}>
                    {f.options.map(o => <option key={o}>{o}</option>)}
                  </select>
                : <input type={f.type} className="input" defaultValue={f.default} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }} />
              }
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-primary" onClick={handleRun} disabled={running} style={{ minWidth: 160 }}>
            {running ? <><RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> Running...</> : <><Play size={13} /> Run Walk-Forward</>}
          </button>
          <button className="btn btn-ghost"><Download size={13} /> Export Results</button>
          {done && <span className="badge badge-live" style={{ alignSelf: 'center' }}>Complete — 8 windows</span>}
        </div>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-4 gap-4" style={{ marginBottom: 'var(--sp-5)' }}>
        {METRICS.map(m => (
          <div key={m.name} className="metric-card" style={{ borderTop: `2px solid ${m.color}` }}>
            <div className="metric-label">{m.name}</div>
            <div className="metric-value" style={{ color: m.color, fontSize: 'var(--text-xl)' }}>{m.value}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-dim)', marginTop: 2 }}>{m.formula}</div>
            <div style={{ fontSize: '10px', color: m.pass ? 'var(--signal-buy)' : 'var(--signal-sell)', marginTop: 4 }}>
              {m.pass ? '✓' : '✗'} Target: {m.target}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 'var(--sp-4)' }}>
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>Out-of-Sample Equity Curve — 6yr Walk-Forward</div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={equityData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="eqGrad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-red)" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="var(--accent-red)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={20} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} width={65} tickFormatter={v => '$' + (v / 1000).toFixed(0) + 'k'} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="equity" stroke="var(--accent-red)" strokeWidth={2} fill="url(#eqGrad2)" dot={false} name="OOS Equity" />
              <Line type="monotone" dataKey="benchmark" stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="5 5" dot={false} name="Benchmark" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>Sharpe by Window</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={wfWindows} margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis dataKey="window" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={30} />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine y={1.5} stroke="var(--signal-hold)" strokeDasharray="4 4" label={{ value: 'Target', fill: 'var(--signal-hold)', fontSize: 10 }} />
              <Line type="monotone" dataKey="sharpe" stroke="var(--accent-red)" strokeWidth={2} dot={{ fill: 'var(--accent-red)', r: 4 }} name="Sharpe" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
