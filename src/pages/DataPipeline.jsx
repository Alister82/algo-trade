import { useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Database, Wifi, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'

const DATA_SOURCES = [
  { type: 'OHLCV (Stocks)', source: 'Yahoo Finance (free) / Polygon.io', freq: '1min / Daily', cost: 'Free–$29/mo', status: 'active', color: 'var(--signal-buy)' },
  { type: 'OHLCV (Forex)', source: 'OANDA / Dukascopy / TwelveData', freq: 'Tick / 1min', cost: 'Free–$50/mo', status: 'active', color: 'var(--signal-buy)' },
  { type: 'Order Book L2', source: 'Interactive Brokers / Alpaca', freq: 'Real-time', cost: 'Broker fee', status: 'inactive', color: 'var(--text-muted)' },
  { type: 'Financial News', source: 'NewsAPI / Benzinga / Reuters', freq: 'Real-time', cost: '$0–$149/mo', status: 'active', color: 'var(--signal-buy)' },
  { type: 'Economic Calendar', source: 'Investing.com / ForexFactory', freq: 'Event-based', cost: 'Free', status: 'active', color: 'var(--signal-buy)' },
  { type: 'Social Sentiment', source: 'Twitter/X API / Reddit (PRAW)', freq: 'Real-time', cost: 'Free–$100/mo', status: 'inactive', color: 'var(--text-muted)' },
  { type: 'Options Flow', source: 'Unusual Whales / Market Chameleon', freq: 'Real-time', cost: '$50/mo', status: 'inactive', color: 'var(--text-muted)' },
  { type: 'Macro Data', source: 'FRED (Federal Reserve) / World Bank', freq: 'Monthly', cost: 'Free', status: 'active', color: 'var(--signal-buy)' },
]

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></div>)}
    </div>
  )
}

export default function DataPipeline() {
  const [refreshing, setRefreshing] = useState(false)
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1500) }

  const throughputData = Array.from({ length: 40 }, (_, i) => ({
    t: `${i}s`, records: Math.floor(800 + Math.random() * 400), latency: Math.floor(12 + Math.random() * 18)
  }))

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-orange)' }}>⬡ DATA</div>
        <h1 className="page-title">Data Pipeline & Sources</h1>
        <p className="page-subtitle">Multi-source data ingestion: real-time WebSocket streams + REST polling for historical OHLCV, news, sentiment, and macro data.</p>
      </div>

      <div style={{ display: 'flex', gap: 'var(--sp-4)', marginBottom: 'var(--sp-5)', flexWrap: 'wrap' }}>
        {[
          { label: 'Active Sources', val: '5 / 8', color: 'var(--signal-buy)' },
          { label: 'Records Today', val: '2.4M', color: 'var(--accent-cyan)' },
          { label: 'Avg Latency', val: '18ms', color: 'var(--accent-purple)' },
          { label: 'Buffer Size', val: '14.2MB', color: 'var(--accent-gold)' },
        ].map(m => (
          <div key={m.label} className="metric-card" style={{ flex: 1, minWidth: 150, borderTop: `2px solid ${m.color}` }}>
            <div className="metric-label">{m.label}</div>
            <div className="metric-value" style={{ color: m.color, fontSize: 'var(--text-xl)' }}>{m.val}</div>
          </div>
        ))}
        <button className="btn btn-accent" onClick={handleRefresh} style={{ alignSelf: 'flex-end', marginBottom: 0 }}>
          <RefreshCw size={13} style={{ animation: refreshing ? 'spin 1s linear infinite' : 'none' }} /> Refresh Feeds
        </button>
      </div>

      {/* Throughput chart */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Live Ingestion Throughput (records/sec)</div>
        <ResponsiveContainer width="100%" height={120}>
          <AreaChart data={throughputData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="throughGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent-orange)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--accent-orange)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
            <XAxis dataKey="t" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={8} />
            <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="records" stroke="var(--accent-orange)" strokeWidth={1.5} fill="url(#throughGrad)" dot={false} name="Records/s" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Data sources table */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Data Sources Registry</div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Data Type</th><th>Source / API</th><th>Frequency</th><th>Cost</th><th>Status</th></tr></thead>
            <tbody>
              {DATA_SOURCES.map((d, i) => (
                <tr key={i}>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'var(--font-sans)' }}>{d.type}</td>
                  <td style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>{d.source}</td>
                  <td>{d.freq}</td>
                  <td>{d.cost}</td>
                  <td>
                    {d.status === 'active'
                      ? <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><CheckCircle size={11} color="var(--signal-buy)" /><span style={{ fontSize: '11px', color: 'var(--signal-buy)' }}>Active</span></div>
                      : <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}><AlertCircle size={11} color="var(--text-muted)" /><span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Not configured</span></div>
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
