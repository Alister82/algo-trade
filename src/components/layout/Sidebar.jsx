import { useState, useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Database, BrainCircuit, Shield,
  PlayCircle, BarChart3, MessageSquare, Layers,
  BookOpen, Calendar, ChevronRight, Activity,
  TrendingUp, TrendingDown, Zap
} from 'lucide-react'

const navSections = [
  { id: 'overview',    label: 'Overview',        icon: LayoutDashboard, color: '#00D4FF', path: '/' },
  { id: 'data',        label: 'Data Pipeline',   icon: Database,        color: '#FF6B35', path: '/data' },
  { id: 'models',      label: 'AI Models',       icon: BrainCircuit,    color: '#A259FF', path: '/models' },
  { id: 'risk',        label: 'Risk Engine',      icon: Shield,          color: '#00FF9F', path: '/risk' },
  { id: 'execution',   label: 'Execution',        icon: PlayCircle,      color: '#FFD700', path: '/execution' },
  { id: 'backtesting', label: 'Backtesting',      icon: BarChart3,       color: '#FF4B6E', path: '/backtesting' },
  { id: 'sentiment',   label: 'Sentiment / NLP',  icon: MessageSquare,   color: '#FF9500', path: '/sentiment' },
  { id: 'stack',       label: 'Tech Stack',       icon: Layers,          color: '#00D4FF', path: '/stack' },
  { id: 'research',    label: 'PhD Research',     icon: BookOpen,        color: '#A259FF', path: '/research' },
  { id: 'roadmap',     label: 'Roadmap',          icon: Calendar,        color: '#00FF9F', path: '/roadmap' },
]

function MiniTicker() {
  const [prices, setPrices] = useState([
    { sym: 'AAPL', price: 189.45, chg: +0.83 },
    { sym: 'TSLA', price: 248.12, chg: -1.24 },
    { sym: 'EUR/USD', price: 1.0842, chg: +0.02 },
    { sym: 'GBP/USD', price: 1.2731, chg: -0.04 },
    { sym: 'BTC/USD', price: 67430, chg: +2.1 },
    { sym: 'NVDA', price: 875.20, chg: +3.44 },
    { sym: 'SPY', price: 524.78, chg: +0.41 },
    { sym: 'USD/JPY', price: 154.82, chg: +0.15 },
  ])

  useEffect(() => {
    const interval = setInterval(() => {
      setPrices(prev => prev.map(p => ({
        ...p,
        price: +(p.price * (1 + (Math.random() - 0.5) * 0.002)).toFixed(p.price > 100 ? 2 : 4),
        chg: +(p.chg + (Math.random() - 0.5) * 0.1).toFixed(2),
      })))
    }, 1800)
    return () => clearInterval(interval)
  }, [])

  const items = [...prices, ...prices]

  return (
    <div style={{ overflow: 'hidden', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-surface)' }}>
      <div style={{
        display: 'flex', gap: '32px', padding: '5px 16px',
        animation: 'ticker-scroll 28s linear infinite',
        width: 'max-content',
      }}>
        {items.map((p, i) => (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
            <span style={{ color: 'var(--text-muted)', letterSpacing: '0.5px' }}>{p.sym}</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{p.price.toLocaleString()}</span>
            <span style={{ color: p.chg >= 0 ? 'var(--signal-buy)' : 'var(--signal-sell)', fontSize: '10px' }}>
              {p.chg >= 0 ? '▲' : '▼'} {Math.abs(p.chg).toFixed(2)}%
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

export default function Sidebar({ collapsed, setCollapsed }) {
  const location = useLocation()

  return (
    <aside style={{
      position: 'fixed', left: 0, top: 0, bottom: 0,
      width: 'var(--sidebar-w)',
      background: 'var(--bg-surface)',
      borderRight: '1px solid var(--border-default)',
      display: 'flex', flexDirection: 'column',
      zIndex: 100,
      transition: 'width var(--transition-slow)',
    }}>
      {/* Logo */}
      <div style={{
        padding: '0 var(--sp-5)',
        height: 'var(--header-h)',
        display: 'flex', alignItems: 'center', gap: '10px',
        borderBottom: '1px solid var(--border-default)',
      }}>
        <div style={{
          width: 30, height: 30, borderRadius: '6px',
          background: 'linear-gradient(135deg, #00D4FF, #A259FF)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <Zap size={16} fill="#fff" color="#fff" />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)', letterSpacing: '0.3px' }}>AlgoTrade</div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>AI SYSTEM v1.0</div>
        </div>
      </div>

      {/* Ticker */}
      <MiniTicker />

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
        {navSections.map(sec => {
          const Icon = sec.icon
          const isActive = sec.path === '/' ? location.pathname === '/' : location.pathname.startsWith(sec.path)
          return (
            <NavLink
              key={sec.id}
              to={sec.path}
              style={{ textDecoration: 'none' }}
            >
              <div style={{
                display: 'flex', alignItems: 'center', gap: '11px',
                padding: '9px 18px',
                cursor: 'pointer',
                borderLeft: `3px solid ${isActive ? sec.color : 'transparent'}`,
                background: isActive ? `${sec.color}10` : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                fontSize: 'var(--text-sm)',
                fontWeight: isActive ? 600 : 400,
                transition: 'all var(--transition-base)',
                letterSpacing: '0.2px',
              }}
                onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = 'var(--bg-elevated)'; e.currentTarget.style.color = 'var(--text-secondary)' } }}
                onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' } }}
              >
                <Icon size={15} color={isActive ? sec.color : 'currentColor'} />
                <span style={{ flex: 1 }}>{sec.label}</span>
                {isActive && <ChevronRight size={12} color={sec.color} />}
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: 'var(--sp-4) var(--sp-5)',
        borderTop: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <div className="live-dot" />
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Paper Trading Active</span>
        </div>
        <div style={{ fontSize: '10px', color: 'var(--text-dim)', letterSpacing: '0.3px' }}>
          PhD Research Build — Alister
        </div>
      </div>
    </aside>
  )
}
