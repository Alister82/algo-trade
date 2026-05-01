/**
 * components/sentiment/SentimentPanel.jsx
 * Sentiment score list + gauge per symbol
 */
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { sentimentColor } from '../../utils/colors'
import { SYMBOLS } from '../../utils/mockData'

function SentimentGauge({ score }) {
  const pct = ((score + 1) / 2) * 100
  const col = sentimentColor(score)
  return (
    <div style={{ height: 8, background: 'var(--bg-overlay)', borderRadius: 4, position: 'relative', flex: 1 }}>
      <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'var(--border-default)' }} />
      <div style={{
        position: 'absolute',
        left: `${Math.min(Math.max(pct, 4), 96)}%`,
        transform: 'translateX(-50%)',
        top: -2, width: 12, height: 12,
        borderRadius: '50%',
        background: col,
        border: '2px solid var(--bg-card)',
        transition: 'left 0.4s ease',
      }} />
      <div style={{ height: '100%', background: `linear-gradient(to right, var(--signal-sell)33, var(--signal-hold)33, var(--signal-buy)33)`, borderRadius: 4 }} />
    </div>
  )
}

export default function SentimentPanel({ sentiments = [], selected, onSelect }) {
  const items = sentiments.length
    ? sentiments
    : SYMBOLS.map(sym => ({ sym, score: +(Math.random() * 2 - 1).toFixed(2) }))

  return (
    <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>
        Sentiment by Symbol
      </div>
      {items.map(s => {
        const col = sentimentColor(s.score)
        const isSelected = selected === s.sym
        return (
          <div
            key={s.sym}
            onClick={() => onSelect?.(s.sym)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 10px', borderRadius: 'var(--radius-md)', marginBottom: 4,
              cursor: 'pointer',
              background: isSelected ? 'var(--bg-elevated)' : 'transparent',
              transition: 'background var(--transition-base)',
            }}
            onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = 'var(--bg-elevated)' }}
            onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = isSelected ? 'var(--bg-elevated)' : 'transparent' }}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)', width: 70, flexShrink: 0 }}>{s.sym}</span>
            <SentimentGauge score={s.score} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', fontWeight: 700, color: col, width: 50, textAlign: 'right', flexShrink: 0 }}>
              {s.score > 0 ? '+' : ''}{s.score.toFixed(2)}
            </span>
            <div style={{ flexShrink: 0 }}>
              {s.score > 0.2  ? <TrendingUp   size={13} color="var(--signal-buy)"  />
               : s.score < -0.2 ? <TrendingDown size={13} color="var(--signal-sell)" />
               : <Minus size={13} color="var(--signal-hold)" />}
            </div>
          </div>
        )
      })}
    </div>
  )
}
