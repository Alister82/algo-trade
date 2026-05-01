import { useState, useEffect, useRef } from 'react'
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine
} from 'recharts'
import {
  TrendingUp, TrendingDown, Activity, Zap, AlertTriangle,
  CheckCircle, XCircle, Clock, Target, DollarSign,
  ArrowUpRight, ArrowDownRight, RefreshCw, Eye, EyeOff
} from 'lucide-react'
import { useWsEvent } from '../hooks/useWebSocket'
import { usePortfolio } from '../hooks/usePortfolio'
import { api } from '../services/api'
import TradingUniverse from '../components/dashboard/TradingUniverse'
import { useLivePrices, SYMBOLS, fmt } from '../utils/mockData'

// ── Custom tooltip ──────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)',
      borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '11px',
      fontFamily: 'var(--font-mono)',
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 6, fontSize: '10px' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toLocaleString() : p.value}</strong>
        </div>
      ))}
    </div>
  )
}

// ── Metric card ─────────────────────────────────────────────────
function MetricCard({ label, value, delta, deltaLabel, icon: Icon, color = 'var(--accent-cyan)', prefix = '' }) {
  const pos = delta >= 0
  return (
    <div className="metric-card" style={{ borderTop: `2px solid ${color}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div className="metric-label">{label}</div>
        {Icon && <Icon size={14} color={color} style={{ opacity: 0.7 }} />}
      </div>
      <div className="metric-value" style={{ color }}>
        {prefix}{typeof value === 'number' ? value.toLocaleString() : value}
      </div>
      {delta !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {pos ? <ArrowUpRight size={11} color="var(--signal-buy)" /> : <ArrowDownRight size={11} color="var(--signal-sell)" />}
          <span className={`metric-delta ${pos ? 'positive' : 'negative'}`}>
            {pos ? '+' : ''}{typeof delta === 'number' ? delta.toFixed(2) : delta}% {deltaLabel}
          </span>
        </div>
      )}
    </div>
  )
}

// ── Signal feed item ────────────────────────────────────────────
function SignalItem({ signal, isNew }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '9px 14px',
      background: isNew ? `${signal.action === 'BUY' ? 'var(--signal-buy)' : signal.action === 'SELL' ? 'var(--signal-sell)' : 'var(--signal-hold)'}08` : 'transparent',
      borderBottom: '1px solid var(--border-subtle)',
      animation: isNew ? 'fadeIn 0.3s ease' : 'none',
      transition: 'background 0.5s ease',
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-dim)', width: 48 }}>{signal.time}</span>
      <span className={`badge badge-${signal.action.toLowerCase()}`} style={{ minWidth: 42, justifyContent: 'center', fontSize: '10px' }}>
        {signal.action}
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', width: 80 }}>
        {signal.symbol}
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-secondary)' }}>
        @ {fmt.price(signal.price)}
      </span>
      <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Conf</span>
        <div style={{ width: 60, height: 4, background: 'var(--bg-overlay)', borderRadius: 2 }}>
          <div style={{ width: `${signal.confidence * 100}%`, height: '100%', background: signal.confidence > 0.8 ? 'var(--signal-buy)' : signal.confidence > 0.65 ? 'var(--signal-hold)' : 'var(--text-muted)', borderRadius: 2, transition: 'width 0.3s' }} />
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-secondary)', width: 34 }}>
          {(signal.confidence * 100).toFixed(0)}%
        </span>
      </div>
    </div>
  )
}

// ── Risk gauge ──────────────────────────────────────────────────
function RiskGauge({ label, value, max, color, warning = 70, danger = 90 }) {
  const pct = Math.min((value / max) * 100, 100)
  const col = pct >= danger ? 'var(--signal-sell)' : pct >= warning ? 'var(--signal-hold)' : color
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: col, fontWeight: 600 }}>
          {value.toFixed(2)} / {max}
        </span>
      </div>
      <div style={{ height: 5, background: 'var(--bg-overlay)', borderRadius: 3 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: col, borderRadius: 3, transition: 'width 0.6s ease, background 0.3s' }} />
      </div>
    </div>
  )
}

// ── Open positions table ─────────────────────────────────────────
function PositionsTable({ prices, positions }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Symbol</th><th>Dir</th><th>Qty</th>
            <th>Entry</th><th>Current</th><th>P&L</th>
            <th>SL</th><th>TP</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {positions.length === 0 && (
            <tr><td colSpan="9" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>No open positions</td></tr>
          )}
          {positions.map(pos => {
            const current = prices[pos.symbol]?.price ?? pos.entry
            const pnl = pos.direction === 'BUY'
              ? (current - pos.entry) * pos.qty
              : (pos.entry - current) * pos.qty
            const pnlPct = (pnl / (pos.entry * pos.qty)) * 100
            return (
              <tr key={pos.id}>
                <td><span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{pos.symbol}</span></td>
                <td><span className={`badge badge-${pos.direction.toLowerCase()}`} style={{ fontSize: '10px' }}>{pos.direction}</span></td>
                <td>{pos.qty.toLocaleString()}</td>
                <td>{fmt.price(pos.entry, 4)}</td>
                <td style={{ color: 'var(--text-primary)' }}>{fmt.price(current, 4)}</td>
                <td style={{ color: pnl >= 0 ? 'var(--signal-buy)' : 'var(--signal-sell)', fontWeight: 600 }}>
                  {pnl >= 0 ? '+' : ''}${Math.abs(pnl).toFixed(2)}
                  <span style={{ fontSize: '10px', marginLeft: 4 }}>({pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%)</span>
                </td>
                <td style={{ color: 'var(--signal-sell)' }}>{fmt.price(pos.sl, 4)}</td>
                <td style={{ color: 'var(--signal-buy)' }}>{fmt.price(pos.tp, 4)}</td>
                <td><CheckCircle size={13} color="var(--signal-buy)" /></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Main Overview Page ──────────────────────────────────────────
export default function Overview() {
  const [chartData, setChartData] = useState([])
  const [equityData] = useState([]) // Placeholder, no endpoint for history yet
  const [signals, setSignals] = useState([])
  const [newSignalId, setNewSignalId] = useState(null)
  
  const { portfolio, positions } = usePortfolio()
  const prices = useLivePrices(SYMBOLS)

  // Fetch initial OHLCV for chart
  useEffect(() => {
    api.getOHLCV('AAPL', 80).then(res => {
      if (res.bars) {
        setChartData(res.bars.map(b => ({
          time: new Date(b.timestamp).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          price: b.close,
          close: b.close
        })))
      }
    }).catch(console.error)
  }, [])

  // Live prices update chart
  useWsEvent('prices', (data) => {
    if (data.AAPL) {
      setChartData(prev => {
        if (!prev.length) return prev
        const last = prev[prev.length - 1]
        const newCandle = {
          ...last,
          time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          price: data.AAPL,
          close: data.AAPL,
        }
        return [...prev.slice(-79), newCandle]
      })
    }
  }, [])

  // Live signals feed
  useWsEvent('signal', (data) => {
    setSignals(prev => [data, ...prev.slice(0, 19)])
    setNewSignalId(data.id)
    setTimeout(() => setNewSignalId(null), 1200)
  }, [])

  const latestPrice = chartData[chartData.length - 1]?.price ?? 0
  const prevPrice = chartData[chartData.length - 2]?.price ?? 0
  const priceUp = latestPrice >= prevPrice

  return (
    <div className="animate-fadein">
      {/* Page header */}
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-cyan)' }}>◈ OVERVIEW</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h1 className="page-title">Trading Dashboard</h1>
            <p className="page-subtitle">Real-time portfolio monitoring, AI signal feed, and risk overview</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            <span className="badge badge-paper">Paper Mode</span>
            <span className="badge badge-live">{portfolio.open_positions} Positions Open</span>
          </div>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-4 gap-4" style={{ marginBottom: 'var(--sp-6)' }}>
        <MetricCard label="Portfolio Equity" value={`$${portfolio.equity.toLocaleString()}`} delta={portfolio.daily_pnl_pct} deltaLabel="today" icon={DollarSign} color="var(--accent-cyan)" />
        <MetricCard label="Daily P&L" value={`${portfolio.daily_pnl >= 0 ? '+' : ''}$${Math.abs(portfolio.daily_pnl).toLocaleString()}`} delta={portfolio.daily_pnl_pct} deltaLabel="today" icon={portfolio.daily_pnl >= 0 ? TrendingUp : TrendingDown} color={portfolio.daily_pnl >= 0 ? "var(--signal-buy)" : "var(--signal-sell)"} />
        <MetricCard label="Win Rate (30d)" value="63.4%" delta={2.1} deltaLabel="vs last month" icon={Target} color="var(--accent-purple)" />
        <MetricCard label="Sharpe Ratio" value="1.87" delta={0.12} deltaLabel="vs baseline" icon={Activity} color="var(--accent-gold)" />
      </div>

      {/* Main charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--sp-4)', marginBottom: 'var(--sp-4)' }}>
        {/* Price chart */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
            <div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>AAPL · 5M</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--text-primary)' }}>
                  ${latestPrice.toFixed(2)}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', color: priceUp ? 'var(--signal-buy)' : 'var(--signal-sell)', fontWeight: 600 }}>
                  {priceUp ? '▲' : '▼'} {Math.abs(((latestPrice - prevPrice) / prevPrice) * 100).toFixed(3)}%
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {['1M', '5M', '15M', '1H'].map(t => (
                <button key={t} className={`btn btn-sm btn-ghost`} style={{ padding: '3px 10px', fontSize: '10px' }}>{t}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={15} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} width={55} />
              <Tooltip content={<ChartTooltip />} />
              <Area type="monotone" dataKey="price" stroke="var(--accent-cyan)" strokeWidth={1.5} fill="url(#priceGrad)" dot={false} name="Price" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Risk panel */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 'var(--sp-4)' }}>
            Risk Monitor
          </div>
          <RiskGauge label="Daily Drawdown" value={1.23} max={3} color="var(--accent-cyan)" warning={60} danger={85} />
          <RiskGauge label="Capital At Risk" value={4.8} max={10} color="var(--accent-purple)" warning={65} danger={85} />
          <RiskGauge label="Positions Used" value={3} max={5} color="var(--accent-gold)" warning={70} danger={90} />
          <RiskGauge label="Margin Level" value={182} max={300} color="var(--accent-cyan)" warning={50} danger={33} />
          <div style={{ marginTop: 'var(--sp-4)', padding: 'var(--sp-3)', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', borderLeft: '3px solid var(--signal-buy)' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--signal-buy)', fontWeight: 600, marginBottom: 4 }}>All Systems Normal</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>No circuit breakers active · News blackout: clear</div>
          </div>
        </div>

        {/* Trading Universe */}
        <TradingUniverse />
      </div>

      {/* Equity curve */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)', marginBottom: 'var(--sp-4)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
          <div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 4 }}>Equity Curve — 90 Days</div>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>Strategy vs Buy & Hold Benchmark</span>
          </div>
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 20, height: 2, background: 'var(--accent-cyan)' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Strategy</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 20, height: 2, background: 'var(--text-dim)', borderBottom: '2px dashed var(--text-dim)' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Benchmark</span>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={equityData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00D4FF" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#00D4FF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={12} />
            <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} width={65} tickFormatter={v => '$' + (v / 1000).toFixed(0) + 'k'} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="equity" stroke="var(--accent-cyan)" strokeWidth={2} fill="url(#eqGrad)" dot={false} name="Strategy" />
            <Line type="monotone" dataKey="benchmark" stroke="var(--text-muted)" strokeWidth={1} strokeDasharray="5 5" dot={false} name="Benchmark" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom row: positions + signals */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 'var(--sp-4)' }}>
        {/* Open positions */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Open Positions</div>
            <span className="badge badge-live">{positions.length} Active</span>
          </div>
          <PositionsTable prices={prices} positions={positions} />
        </div>

        {/* Signal feed */}
        <div className="card-elevated" style={{ overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--sp-5)', paddingBottom: 'var(--sp-3)', borderBottom: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>AI Signal Feed</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div className="live-dot" style={{ background: 'var(--accent-cyan)' }} />
              <span style={{ fontSize: '10px', color: 'var(--accent-cyan)' }}>Live</span>
            </div>
          </div>
          <div style={{ maxHeight: 340, overflowY: 'auto' }}>
            {signals.map(sig => (
              <SignalItem key={sig.id} signal={sig} isNew={sig.id === newSignalId} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
