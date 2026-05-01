import { useState, useEffect } from 'react'
import { CheckCircle, XCircle, Link, Settings } from 'lucide-react'
import { useLivePrices, SYMBOLS, fmt } from '../utils/mockData'

const BROKERS = [
  { id: 'mt5', name: 'MetaTrader 5', assets: 'Forex, CFDs, Crypto', type: 'Paper Demo', status: 'connected', balance: 10000, color: '#00D4FF' },
  { id: 'alpaca', name: 'Alpaca Markets', assets: 'US Equities, Crypto', type: 'Paper Trading', status: 'connected', balance: 94287.5, color: '#A259FF' },
  { id: 'oanda', name: 'OANDA', assets: 'Forex, CFDs', type: 'Practice', status: 'disconnected', balance: 0, color: '#FF6B35' },
  { id: 'ibkr', name: 'Interactive Brokers', assets: 'Stocks, Options, Futures', type: 'Paper', status: 'disconnected', balance: 0, color: '#FFD700' },
]

const ORDERS = [
  { id: 'T001', time: '09:32:11', symbol: 'AAPL', dir: 'BUY', qty: 50, price: 186.20, sl: 182.50, tp: 193.80, status: 'filled', broker: 'Alpaca' },
  { id: 'T002', time: '10:14:55', symbol: 'EUR/USD', dir: 'SELL', qty: 10000, price: 1.08650, sl: 1.09200, tp: 1.07800, status: 'filled', broker: 'MT5' },
  { id: 'T003', time: '11:02:30', symbol: 'NVDA', dir: 'BUY', qty: 15, price: 862.40, sl: 840.00, tp: 910.00, status: 'filled', broker: 'Alpaca' },
  { id: 'T004', time: '11:28:04', symbol: 'GBP/USD', dir: 'BUY', qty: 5000, price: 1.27310, sl: 1.26800, tp: 1.28100, status: 'pending', broker: 'MT5' },
]

export default function Execution() {
  const prices = useLivePrices(SYMBOLS)
  const [manualOrder, setManualOrder] = useState({ symbol: 'AAPL', direction: 'BUY', qty: 10 })

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-gold)' }}>◇ EXECUTION</div>
        <h1 className="page-title">Broker Connectivity & Execution</h1>
        <p className="page-subtitle">Connect to MT5, Alpaca, IBKR, and OANDA. All trades in simulation mode — no real funds at risk.</p>
      </div>

      {/* Broker status */}
      <div className="grid grid-2 gap-4" style={{ marginBottom: 'var(--sp-5)' }}>
        {BROKERS.map(b => (
          <div key={b.id} className="card-elevated" style={{ padding: 'var(--sp-5)', borderTop: `2px solid ${b.color}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>{b.name}</div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 2 }}>{b.assets}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {b.status === 'connected'
                  ? <><CheckCircle size={13} color="var(--signal-buy)" /><span style={{ fontSize: '11px', color: 'var(--signal-buy)', fontWeight: 600 }}>Connected</span></>
                  : <><XCircle size={13} color="var(--text-muted)" /><span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Disconnected</span></>
                }
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)' }}>{b.type}</div>
                {b.status === 'connected' && (
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', color: b.color, fontWeight: 700 }}>
                    ${b.balance.toLocaleString()}
                  </div>
                )}
              </div>
              <button className="btn btn-ghost btn-sm">
                {b.status === 'connected' ? <><Settings size={11} /> Configure</> : <><Link size={11} /> Connect</>}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Order history + manual entry */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 'var(--sp-4)' }}>
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Order History</div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>ID</th><th>Time</th><th>Symbol</th><th>Dir</th><th>Qty</th><th>Price</th><th>SL</th><th>TP</th><th>Status</th><th>Broker</th></tr></thead>
              <tbody>
                {ORDERS.map(o => (
                  <tr key={o.id}>
                    <td style={{ color: 'var(--text-primary)' }}>{o.id}</td>
                    <td style={{ fontSize: '10px' }}>{o.time}</td>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{o.symbol}</td>
                    <td><span className={`badge badge-${o.dir.toLowerCase()}`} style={{ fontSize: '10px' }}>{o.dir}</span></td>
                    <td>{o.qty.toLocaleString()}</td>
                    <td>{fmt.price(o.price, 5)}</td>
                    <td style={{ color: 'var(--signal-sell)' }}>{fmt.price(o.sl, 5)}</td>
                    <td style={{ color: 'var(--signal-buy)' }}>{fmt.price(o.tp, 5)}</td>
                    <td><span className={o.status === 'filled' ? 'badge badge-live' : 'badge badge-hold'} style={{ fontSize: '10px' }}>{o.status}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '11px' }}>{o.broker}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Manual order */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>Manual Order Entry</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'Symbol', type: 'select', options: SYMBOLS, key: 'symbol' },
              { label: 'Direction', type: 'select', options: ['BUY', 'SELL'], key: 'direction' },
              { label: 'Quantity', type: 'number', key: 'qty' },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: 5 }}>{f.label}</label>
                {f.type === 'select'
                  ? <select className="input select" value={manualOrder[f.key]} onChange={e => setManualOrder(p => ({ ...p, [f.key]: e.target.value }))} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}>
                      {f.options.map(o => <option key={o}>{o}</option>)}
                    </select>
                  : <input type="number" className="input" value={manualOrder[f.key]} onChange={e => setManualOrder(p => ({ ...p, [f.key]: e.target.value }))} style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }} />
                }
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>BUY Market</button>
              <button className="btn btn-danger" style={{ flex: 1, justifyContent: 'center' }}>SELL Market</button>
            </div>
            <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: 'var(--sp-3)', fontSize: '11px', color: 'var(--signal-hold)', textAlign: 'center' }}>
              ⚠ Paper trading — no real funds
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
