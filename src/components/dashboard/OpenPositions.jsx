/**
 * components/dashboard/OpenPositions.jsx
 * Live open positions table with real-time P&L
 */
import { CheckCircle } from 'lucide-react'
import { fmt } from '../../utils/formatters'
import { pnlColor, signalColor } from '../../utils/colors'
import StatusBadge from '../common/StatusBadge'

export default function OpenPositions({ positions = [], prices = {} }) {
  return (
    <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Open Positions</span>
        <StatusBadge variant="live" dot>{positions.length} Active</StatusBadge>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Symbol</th><th>Dir</th><th>Qty</th>
              <th>Entry</th><th>Current</th><th>P&L</th>
              <th>SL</th><th>TP</th><th>OK</th>
            </tr>
          </thead>
          <tbody>
            {positions.map(pos => {
              const current = prices[pos.symbol]?.price ?? pos.entry
              const pnl = pos.direction === 'BUY'
                ? (current - pos.entry) * pos.qty
                : (pos.entry - current) * pos.qty
              const pnlPct = (pnl / (pos.entry * pos.qty)) * 100

              return (
                <tr key={pos.id}>
                  <td><span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{pos.symbol}</span></td>
                  <td><StatusBadge variant={pos.direction.toLowerCase()}>{pos.direction}</StatusBadge></td>
                  <td>{pos.qty.toLocaleString()}</td>
                  <td>{fmt.price(pos.entry, 4)}</td>
                  <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{fmt.price(current, 4)}</td>
                  <td style={{ color: pnlColor(pnl), fontWeight: 600 }}>
                    {fmt.signedDollar(pnl)}
                    <span style={{ fontSize: '10px', marginLeft: 4 }}>({fmt.pct(pnlPct)})</span>
                  </td>
                  <td style={{ color: 'var(--signal-sell)' }}>{fmt.price(pos.sl, 4)}</td>
                  <td style={{ color: 'var(--signal-buy)' }}>{fmt.price(pos.tp, 4)}</td>
                  <td><CheckCircle size={13} color="var(--signal-buy)" /></td>
                </tr>
              )
            })}
            {positions.length === 0 && (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 'var(--sp-5)' }}>
                  No open positions
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
