/**
 * hooks/usePortfolio.js
 * Portfolio state — real-time equity, P&L, positions, balance.
 */
import { useState, useEffect } from 'react'
import { useWsEvent } from './useWebSocket'
import { api } from '../services/api'

const DEFAULT_PORTFOLIO = {
  balance:      0,
  equity:       0,
  daily_pnl:    0,
  daily_pnl_pct: 0,
  drawdown_pct:  0,
  open_positions: 0,
  mode:         'paper',
}

export function usePortfolio() {
  const [portfolio,  setPortfolio]  = useState(DEFAULT_PORTFOLIO)
  const [positions,  setPositions]  = useState([])
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState(null)

  // Fetch on mount (best-effort — backend may not be running)
  useEffect(() => {
    setLoading(true)
    Promise.all([api.getPortfolio(), api.getPositions()])
      .then(([port, posData]) => {
        setPortfolio(port)
        setPositions(posData.positions || [])
      })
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
