import { useState, useEffect } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { MessageSquare, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { SYMBOLS } from '../utils/mockData'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></div>)}
    </div>
  )
}

const MOCK_NEWS = [
  { sym: 'AAPL', headline: 'Apple reports record iPhone sales driven by AI chip adoption', score: 0.82, source: 'Bloomberg', time: '2m ago' },
  { sym: 'TSLA', headline: 'Tesla misses Q3 delivery estimates, shares fall pre-market', score: -0.71, source: 'Reuters', time: '14m ago' },
  { sym: 'NVDA', headline: 'NVIDIA unveils Blackwell Ultra architecture at GTC conference', score: 0.91, source: 'TechCrunch', time: '32m ago' },
  { sym: 'EUR/USD', headline: 'ECB signals possible rate cut in December amid disinflation', score: -0.34, source: 'FT', time: '47m ago' },
  { sym: 'SPY', headline: 'Fed minutes show broad agreement to maintain restrictive stance', score: -0.28, source: 'WSJ', time: '1h ago' },
  { sym: 'BTC/USD', headline: 'Bitcoin ETF inflows hit $1.2B weekly record as institutional demand surges', score: 0.88, source: 'CoinDesk', time: '1h ago' },
]

function SentimentGauge({ score }) {
  const pct = ((score + 1) / 2) * 100
  const col = score > 0.2 ? 'var(--signal-buy)' : score < -0.2 ? 'var(--signal-sell)' : 'var(--signal-hold)'
  return (
    <div style={{ marginBottom: 6 }}>
      <div style={{ height: 8, background: 'var(--bg-overlay)', borderRadius: 4, position: 'relative' }}>
        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'var(--border-default)' }} />
        <div style={{ position: 'absolute', left: `${Math.min(pct, 100)}%`, transform: 'translateX(-50%)', top: -2, width: 12, height: 12, borderRadius: '50%', background: col, border: '2px solid var(--bg-card)' }} />
        <div style={{ height: '100%', background: `linear-gradient(to right, var(--signal-sell)44, var(--signal-hold)44, var(--signal-buy)44)`, borderRadius: 4 }} />
      </div>
    </div>
  )
}

export default function Sentiment() {
  const [selected, setSelected] = useState('AAPL')

  const sentimentHistory = Array.from({ length: 30 }, (_, i) => ({
    date: new Date(Date.now() - (29 - i) * 86400000).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    news: +((Math.random() - 0.35) * 1.8).toFixed(2),
    reddit: +((Math.random() - 0.4) * 1.6).toFixed(2),
    combined: +((Math.random() - 0.35) * 1.4).toFixed(2),
  }))

  const symbolSentiments = SYMBOLS.map(sym => {
    const score = +((Math.random() - 0.45) * 1.6).toFixed(2)
    return { sym, score, news: +(score + (Math.random() - 0.5) * 0.3).toFixed(2), reddit: +(score + (Math.random() - 0.5) * 0.4).toFixed(2) }
  })

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-orange)' }}>◬ SENTIMENT</div>
        <h1 className="page-title">Sentiment & NLP Analysis</h1>
        <p className="page-subtitle">FinBERT-powered news sentiment + Reddit social signals as additional alpha sources. Combined weighted score feeds into the ensemble.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        {/* Sentiment by symbol */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Sentiment by Symbol</div>
          {symbolSentiments.map(s => {
            const col = s.score > 0.2 ? 'var(--signal-buy)' : s.score < -0.2 ? 'var(--signal-sell)' : 'var(--signal-hold)'
            return (
              <div key={s.sym}
                onClick={() => setSelected(s.sym)}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px', borderRadius: 'var(--radius-md)', marginBottom: 4, cursor: 'pointer', background: selected === s.sym ? 'var(--bg-elevated)' : 'transparent', transition: 'background var(--transition-base)' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                onMouseLeave={e => e.currentTarget.style.background = selected === s.sym ? 'var(--bg-elevated)' : 'transparent'}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)', width: 70 }}>{s.sym}</span>
                <div style={{ flex: 1 }}><SentimentGauge score={s.score} /></div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', fontWeight: 700, color: col, width: 50, textAlign: 'right' }}>
                  {s.score > 0 ? '+' : ''}{s.score.toFixed(2)}
                </span>
                <div>
                  {s.score > 0.2 ? <TrendingUp size={13} color="var(--signal-buy)" /> : s.score < -0.2 ? <TrendingDown size={13} color="var(--signal-sell)" /> : <Minus size={13} color="var(--signal-hold)" />}
                </div>
              </div>
            )
          })}
        </div>

        {/* Chart + news feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>{selected} — 30d Sentiment History</div>
              <div style={{ display: 'flex', gap: 12 }}>
                {[['var(--accent-orange)', 'News'], ['var(--accent-purple)', 'Reddit'], ['var(--text-primary)', 'Combined']].map(([col, label]) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <div style={{ width: 12, height: 2, background: col }} />
                    <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{label}</span>
                  </div>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={sentimentHistory} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} interval={6} />
                <YAxis tick={{ fontSize: 10, fill: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={30} domain={[-1, 1]} />
                <Tooltip content={<ChartTooltip />} />
                <Line type="monotone" dataKey="news" stroke="var(--accent-orange)" strokeWidth={1.5} dot={false} name="News" />
                <Line type="monotone" dataKey="reddit" stroke="var(--accent-purple)" strokeWidth={1.5} dot={false} name="Reddit" />
                <Line type="monotone" dataKey="combined" stroke="var(--text-primary)" strokeWidth={2} dot={false} name="Combined" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* News feed */}
          <div className="card-elevated" style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)' }}>Live News Feed — FinBERT Scored</div>
            {MOCK_NEWS.map((n, i) => {
              const col = n.score > 0.2 ? 'var(--signal-buy)' : n.score < -0.2 ? 'var(--signal-sell)' : 'var(--signal-hold)'
              return (
                <div key={i} style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <span className="badge badge-info" style={{ fontSize: '10px', whiteSpace: 'nowrap', flexShrink: 0 }}>{n.sym}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 4 }}>{n.headline}</div>
                    <div style={{ display: 'flex', gap: 10, fontSize: '10px', color: 'var(--text-dim)' }}>
                      <span>{n.source}</span>
                      <span>{n.time}</span>
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', fontWeight: 700, color: col, flexShrink: 0 }}>
                    {n.score > 0 ? '+' : ''}{n.score.toFixed(2)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
