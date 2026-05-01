/**
 * components/risk/DrawdownChart.jsx
 * Equity curve + drawdown overlay chart
 */
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Bar } from 'recharts'
import { generateEquityCurve } from '../../utils/mockData'
import { useState } from 'react'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color ?? 'var(--text-primary)' }}>
          {p.name}: <strong>${Number(p.value).toLocaleString()}</strong>
        </div>
      ))}
    </div>
  )
}

export default function DrawdownChart({ days = 90 }) {
  const [data] = useState(() => generateEquityCurve(days))

  return (
    <div>
      {/* Equity curve */}
      <div style={{ marginBottom: 'var(--sp-3)' }}>
        <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>
          Equity vs Benchmark — {days}d
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="eqDD" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="var(--accent-cyan)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="var(--accent-cyan)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={14} />
            <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={60} tickFormatter={v => '$' + (v / 1000).toFixed(0) + 'k'} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="equity"    stroke="var(--accent-cyan)" strokeWidth={2} fill="url(#eqDD)" dot={false} name="Strategy"  />
            <Line type="monotone" dataKey="benchmark" stroke="var(--text-muted)"  strokeWidth={1} strokeDasharray="5 5" dot={false} name="Benchmark" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Drawdown */}
      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 10 }}>Drawdown %</div>
      <ResponsiveContainer width="100%" height={80}>
        <AreaChart data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="var(--signal-sell)" stopOpacity={0.4} />
              <stop offset="95%" stopColor="var(--signal-sell)" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={14} />
          <YAxis tick={{ fontSize: 9, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={35} tickFormatter={v => v + '%'} />
          <Tooltip content={<ChartTooltip />} />
          <Area type="monotone" dataKey="drawdown" stroke="var(--signal-sell)" strokeWidth={1} fill="url(#ddGrad)" dot={false} name="Drawdown" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
