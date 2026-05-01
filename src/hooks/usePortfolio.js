/**
 * hooks/usePortfolio.js
 * Portfolio state — real-time equity, P&L, positions, balance.
 */
import { useState, useEffect } from 'react'
import { useWsEvent } from './useWebSocket'
import { api } from '../services/api'

const DEFAULT_PORTFOLIO = {
  balance:      100_000,
  equity:       104_287.50,
  daily_pnl:    1_842.30,
  daily_pnl_pct: 1.84,
  drawdown_pct:  1.23,
  open_positions: 3,
  mode:         'paper',
}

const DEFAULT_POSITIONS = [
  { id: 1, symbol: 'AAPL',    direction: 'BUY',  qty: 50,    entry: 186.20,  sl: 182.50,  tp: 194.00 },
  { id: 2, symbol: 'EUR/USD', direction: 'SELL', qty: 10000, entry: 1.0865,  sl: 1.0920,  tp: 1.0780 },
  { id: 3, symbol: 'NVDA',    direction: 'BUY',  qty: 15,    entry: 862.40,  sl: 840.00,  tp: 910.00 },
]

export function usePortfolio() {
  const [portfolio,  setPortfolio]  = useState(DEFAULT_PORTFOLIO)
  const [positions,  setPositions]  = useState(DEFAULT_POSITIONS)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)

  // Fetch on mount (best-effort — backend may not be running)
  useEffect(() => {
    setLoading(true)
    api.getPortfolio()
      .then(data => setPortfolio(data))
      .catch(() => { /* keep defaults when backend offline */ })
      .finally(() => setLoading(false))
  }, [])

  // Real-time portfolio updates via WS
  useWsEvent('portfolio', (data) => {
    setPortfolio(prev => ({ ...prev, ...data }))
  }, [])

  return { portfolio, positions, setPositions, loading, error }
}

export default usePortfolio
