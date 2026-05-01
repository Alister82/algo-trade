/**
 * components/dashboard/SignalFeed.jsx
 * Live AI signal stream — BUY/SELL/HOLD with confidence bars
 */
import { useState, useEffect } from 'react'
import { useWsEvent } from '../../hooks/useWebSocket'
import { generateSignal } from '../../utils/mockData'
import { fmt } from '../../utils/formatters'
import { signalColor, confidenceColor } from '../../utils/colors'
import StatusBadge from '../common/StatusBadge'

function SignalItem({ signal, isNew }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '9px 14px',
      borderBottom: '1px solid var(--border-subtle)',
      background: isNew ? `${signalColor(signal.action)}08` : 'transparent',
      animation: isNew ? 'fadeIn 0.3s ease' : 'none',
      transition: 'background 0.5s ease',
    }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-dim)', width: 48, flexShrink: 0 }}>{signal.time}</span>
      <StatusBadge variant={signal.action.toLowerCase()} style={{ minWidth: 42, justifyContent: 'center', fontSize: '10px' }}>
        {signal.action}
      </StatusBadge>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', width: 80, flexShrink: 0 }}>
        {signal.symbol}
      </span>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-secondary)', flex: 1 }}>
        @ {fmt.price(signal.price)}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Conf</span>
        <div style={{ width: 55, height: 4, background: 'var(--bg-overlay)', borderRadius: 2 }}>
          <div style={{
            width: `${signal.confidence * 100}%`, height: '100%',
            background: confidenceColor(signal.confidence),
            borderRadius: 2, transition: 'width 0.3s',
          }} />
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-secondary)', width: 30 }}>
          {Math.round(signal.confidence * 100)}%
        </span>
      </div>
    </div>
  )
}

export default function SignalFeed({ maxItems = 20 }) {
  const [signals,    setSignals]    = useState(() => Array.from({ length: 8 }, generateSignal))
  const [newSignalId, setNewSignalId] = useState(null)

  // Real WS feed
  useWsEvent('signal', (data) => {
    setSignals(prev => [data, ...prev.slice(0, maxItems - 1)])
    setNewSignalId(data.id)
    setTimeout(() => setNewSignalId(null), 1200)
  }, [])

  // Simulated feed (when WS offline)
  useEffect(() => {
    const t = setInterval(() => {
      const sig = generateSignal()
      setSignals(prev => [sig, ...prev.slice(0, maxItems - 1)])
      setNewSignalId(sig.id)
      setTimeout(() => setNewSignalId(null), 1200)
    }, 4500)
    return () => clearInterval(t)
  }, [maxItems])

  return (
    <div className="card-elevated" style={{ overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--sp-5)', paddingBottom: 'var(--sp-3)', borderBottom: '1px solid var(--border-subtle)' }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>AI Signal Feed</span>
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
  )
}
