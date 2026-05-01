// Shared utility: mock data generators for demo mode
import { useState, useEffect } from 'react'

// Generate realistic OHLCV candles
export function generateOHLCV(n = 120, basePrice = 185, volatility = 0.015) {
  const data = []
  let price = basePrice
  const now = Date.now()
  for (let i = n; i >= 0; i--) {
    const change = (Math.random() - 0.48) * volatility
    price = price * (1 + change)
    const open = price
    const close = price * (1 + (Math.random() - 0.5) * 0.008)
    const high = Math.max(open, close) * (1 + Math.random() * 0.005)
    const low = Math.min(open, close) * (1 - Math.random() * 0.005)
    const volume = Math.floor(Math.random() * 5000000 + 1000000)
    data.push({
      time: new Date(now - i * 60000 * 5).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      open: +open.toFixed(2), high: +high.toFixed(2),
      low: +low.toFixed(2), close: +close.toFixed(2),
      volume, price: +close.toFixed(2),
    })
  }
  return data
}

// Generate equity curve data
export function generateEquityCurve(days = 90, startBalance = 100000) {
  const data = []
  let equity = startBalance
  let benchmark = startBalance
  for (let i = days; i >= 0; i--) {
    const ret = (Math.random() - 0.46) * 0.025
    const bret = (Math.random() - 0.48) * 0.015
    equity *= (1 + ret)
    benchmark *= (1 + bret)
    const date = new Date()
    date.setDate(date.getDate() - i)
    data.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      equity: +equity.toFixed(2),
      benchmark: +benchmark.toFixed(2),
      drawdown: +(Math.random() * -8).toFixed(2),
    })
  }
  return data
}

// Signal types
export const SIGNALS = ['BUY', 'SELL', 'HOLD']
export const SYMBOLS = ['AAPL', 'TSLA', 'NVDA', 'EUR/USD', 'GBP/USD', 'SPY', 'QQQ', 'BTC/USD']

// Live signal generator
export function generateSignal() {
  const action = SIGNALS[Math.floor(Math.random() * SIGNALS.length)]
  const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]
  const confidence = +(0.55 + Math.random() * 0.42).toFixed(2)
  const models = {
    lstm: +(0.5 + Math.random() * 0.5).toFixed(2),
    tft: +(0.5 + Math.random() * 0.5).toFixed(2),
    ppo: +(0.5 + Math.random() * 0.5).toFixed(2),
  }
  return {
    id: Math.random().toString(36).slice(2),
    time: new Date().toLocaleTimeString('en-US', { hour12: false }),
    symbol, action, confidence, models,
    price: +(100 + Math.random() * 300).toFixed(2),
    atr: +(1 + Math.random() * 5).toFixed(2),
  }
}

// Custom hook: live price simulation
export function useLivePrices(symbols = SYMBOLS) {
  const [prices, setPrices] = useState(() =>
    Object.fromEntries(symbols.map(s => [s, { price: 100 + Math.random() * 400, chg: 0, chgPct: 0 }]))
  )
  useEffect(() => {
    const interval = setInterval(() => {
      setPrices(prev => {
        const next = { ...prev }
        symbols.forEach(sym => {
          const old = prev[sym]
          const delta = old.price * (Math.random() - 0.499) * 0.003
          const price = +(old.price + delta).toFixed(4)
          const chg = +(old.chg + delta).toFixed(4)
          const chgPct = +((chg / (old.price - chg + 1e-9)) * 100).toFixed(3)
          next[sym] = { price, chg, chgPct }
        })
        return next
      })
    }, 1200)
    return () => clearInterval(interval)
  }, [])
  return prices
}

// Format helpers
export const fmt = {
  price:   (v, d = 2) => v?.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) ?? '--',
  pct:     (v)        => `${v >= 0 ? '+' : ''}${v?.toFixed(2)}%`,
  dollar:  (v)        => `$${Math.abs(v)?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  compact: (v)        => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v),
}
