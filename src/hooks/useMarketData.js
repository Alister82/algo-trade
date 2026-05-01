/**
 * hooks/useMarketData.js
 * Live prices and OHLCV — WS primary, simulated fallback.
 */
import { useState, useEffect, useCallback } from 'react'
import { useWsEvent } from './useWebSocket'
import { generateOHLCV, SYMBOLS } from '../utils/mockData'

const MOCK_BASES = {
  'AAPL': 189.45, 'TSLA': 248.12, 'NVDA': 875.20,
  'EUR/USD': 1.0842, 'GBP/USD': 1.2731,
  'SPY': 524.78, 'QQQ': 448.32, 'BTC/USD': 67430,
}

function makePrices() {
  return Object.fromEntries(
    SYMBOLS.map(sym => [sym, { price: MOCK_BASES[sym] ?? 200, chg: 0, chgPct: 0, symbol: sym }])
  )
}

export function useMarketData() {
  const [prices, setPrices] = useState(makePrices)
  const [ohlcv,  setOhlcv]  = useState(() => generateOHLCV(80, 185))

  // Live WS updates
  useWsEvent('prices', (data) => {
    setPrices(prev => {
      const next = { ...prev }
      Object.entries(data).forEach(([sym, info]) => {
        const old = prev[sym] ?? { price: info.price }
        const chg = info.price - (MOCK_BASES[sym] ?? info.price)
        const chgPct = ((chg / (MOCK_BASES[sym] ?? 1)) * 100)
        next[sym] = { ...old, price: info.price, chg: +chg.toFixed(4), chgPct: +chgPct.toFixed(3) }
      })
      return next
    })
  }, [])

  // Simulated OHLCV tick when no WS
  useEffect(() => {
    const t = setInterval(() => {
      setOhlcv(prev => {
        const last = prev[prev.length - 1]
        const newPrice = +(last.price * (1 + (Math.random() - 0.49) * 0.004)).toFixed(2)
        return [...prev.slice(-79), {
          ...last,
          time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
          price: newPrice, close: newPrice,
        }]
      })
    }, 2500)
    return () => clearInterval(t)
  }, [])

  return { prices, ohlcv }
}

export default useMarketData
