import { useState, useEffect } from 'react'
import { Bell, Settings, Wifi, WifiOff, ChevronDown, Terminal } from 'lucide-react'

const SYMBOLS = ['AAPL', 'TSLA', 'EUR/USD', 'GBP/USD', 'NVDA', 'SPY']

function Clock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
      {time.toLocaleTimeString('en-US', { hour12: false })} UTC
    </span>
  )
}

export default function Header() {
  const [connected, setConnected] = useState(true)
  const [alerts, setAlerts] = useState(3)

  return (
    <header style={{
      position: 'fixed', top: 0, left: 'var(--sidebar-w)', right: 0,
      height: 'var(--header-h)',
      background: 'var(--bg-surface)',
      borderBottom: '1px solid var(--border-default)',
      display: 'flex', alignItems: 'center',
      padding: '0 var(--sp-8)',
      zIndex: 99,
      gap: 'var(--sp-4)',
    }}>
      {/* Left — page context */}
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="live-dot" />
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--signal-buy)', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase' }}>
            Paper Trading
          </span>
          <span style={{ color: 'var(--border-strong)', fontSize: '12px' }}>|</span>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>Simulation Mode — No real funds at risk</span>
        </div>
      </div>

      {/* Center — status bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-5)' }}>
        {/* Account */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>EQUITY</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
            $104,287.50
          </span>
        </div>
        <div style={{ width: '1px', height: 28, background: 'var(--border-default)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>DAILY P&L</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: 'var(--signal-buy)' }}>
            +$1,842.30
          </span>
        </div>
        <div style={{ width: '1px', height: 28, background: 'var(--border-default)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', letterSpacing: '0.5px' }}>DRAWDOWN</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: 'var(--signal-hold)' }}>
            1.23%
          </span>
        </div>
      </div>

      {/* Right — actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
        <Clock />

        {/* Connection */}
        <button
          onClick={() => setConnected(v => !v)}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '5px',
            color: connected ? 'var(--signal-buy)' : 'var(--signal-sell)',
            padding: '4px 8px', borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--text-xs)', fontWeight: 500,
          }}
        >
          {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
          {connected ? 'Connected' : 'Disconnected'}
        </button>

        {/* Alerts */}
        <button style={{
          position: 'relative', background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--text-secondary)', display: 'flex', alignItems: 'center',
          padding: '6px', borderRadius: 'var(--radius-md)',
          transition: 'background var(--transition-base)',
        }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          <Bell size={16} />
          {alerts > 0 && (
            <span style={{
              position: 'absolute', top: 2, right: 2,
              width: 14, height: 14, borderRadius: '50%',
              background: 'var(--signal-sell)', color: '#fff',
              fontSize: '9px', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>{alerts}</span>
          )}
        </button>

        {/* Settings */}
        <button style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--text-secondary)', display: 'flex', alignItems: 'center',
          padding: '6px', borderRadius: 'var(--radius-md)',
          transition: 'background var(--transition-base)',
        }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
          onMouseLeave={e => e.currentTarget.style.background = 'none'}
        >
          <Settings size={16} />
        </button>

        {/* Avatar */}
        <div style={{
          width: 30, height: 30, borderRadius: '50%',
          background: 'linear-gradient(135deg, #00D4FF40, #A259FF40)',
          border: '1px solid var(--border-strong)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '12px', fontWeight: 700, color: 'var(--accent-cyan)',
          cursor: 'pointer',
        }}>
          A
        </div>
      </div>
    </header>
  )
}
