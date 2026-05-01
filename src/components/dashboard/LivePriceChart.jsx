/**
 * components/dashboard/LivePriceChart.jsx
 * Real-time area chart for a single symbol
 */
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      <div style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>${Number(payload[0]?.value).toFixed(2)}</div>
    </div>
  )
}

export default function LivePriceChart({
  data = [],
  color = 'var(--accent-cyan)',
  gradientId = 'priceGrad',
  height = 200,
  showAxes = true,
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={color} stopOpacity={0.25} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {showAxes && (
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
        )}
        {showAxes && (
          <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={15} />
        )}
        {showAxes && (
          <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} width={55} />
        )}
        <Tooltip content={<ChartTooltip />} />
        <Area type="monotone" dataKey="price" stroke={color} strokeWidth={1.5} fill={`url(#${gradientId})`} dot={false} name="Price" />
      </AreaChart>
    </ResponsiveContainer>
  )
}
