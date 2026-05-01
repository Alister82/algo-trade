/**
 * components/dashboard/PortfolioCard.jsx
 * Equity / P&L / Drawdown card with sparkline
 */
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react'
import { fmt } from '../../utils/formatters'
import { pnlColor } from '../../utils/colors'

export default function PortfolioCard({ portfolio = {} }) {
  const {
    equity        = 104287.50,
    daily_pnl     = 1842.30,
    daily_pnl_pct = 1.84,
    drawdown_pct  = 1.23,
    balance       = 100000,
    mode          = 'paper',
  } = portfolio

  const pnlUp = daily_pnl >= 0

  return (
    <div className="card-elevated" style={{ padding: 'var(--sp-5)', borderTop: '2px solid var(--accent-cyan)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Portfolio Summary</span>
        <span style={{ fontSize: '10px', color: 'var(--accent-cyan)', background: 'var(--accent-cyan)15', border: '1px solid var(--accent-cyan)40', borderRadius: 'var(--radius-full)', padding: '2px 8px', fontWeight: 600 }}>
          {mode.toUpperCase()}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-4)' }}>
        {/* Equity */}
        <div>
          <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Net Equity</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--accent-cyan)' }}>
            {fmt.dollar(equity)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>
            Starting: {fmt.dollar(balance)}
          </div>
        </div>

        {/* Daily P&L */}
        <div>
          <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Daily P&L</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800, color: pnlColor(daily_pnl) }}>
            {fmt.signedDollar(daily_pnl)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
            {pnlUp ? <TrendingUp size={11} color="var(--signal-buy)" /> : <TrendingDown size={11} color="var(--signal-sell)" />}
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: pnlColor(daily_pnl) }}>
              {fmt.pct(daily_pnl_pct)}
            </span>
          </div>
        </div>

        {/* Drawdown */}
        <div style={{ gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Daily Drawdown</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: drawdown_pct > 2 ? 'var(--signal-sell)' : 'var(--signal-hold)', fontWeight: 600 }}>
              {fmt.pctAbs(drawdown_pct)} / 3.00%
            </span>
          </div>
          <div style={{ height: 5, background: 'var(--bg-overlay)', borderRadius: 3 }}>
            <div style={{
              width: `${Math.min((drawdown_pct / 3) * 100, 100)}%`,
              height: '100%',
              background: drawdown_pct > 2.5 ? 'var(--signal-sell)' : drawdown_pct > 1.5 ? 'var(--signal-hold)' : 'var(--accent-cyan)',
              borderRadius: 3,
              transition: 'width 0.6s ease',
            }} />
          </div>
        </div>
      </div>
    </div>
  )
}
