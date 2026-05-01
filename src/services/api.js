/**
 * services/api.js
 * FastAPI client — all REST calls to the backend
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) throw new Error(`API ${path} → ${res.status} ${res.statusText}`)
  return res.json()
}

export const api = {
  /* Portfolio */
  getPortfolio:  ()            => request('/api/portfolio'),
  getPositions:  ()            => request('/api/portfolio/positions'),
  /* Market & Universe */
  getPrices:     ()            => request('/api/market/prices'),
  getOHLCV:      (sym, n=100) => request(`/api/market/ohlcv/${sym}?bars=${n}`),
  getUniverse:   ()            => request('/api/market/universe'),
  addToUniverse: (sym)         => request(`/api/market/universe/${sym}`, { method: 'POST' }),
  removeFromUniverse: (sym)    => request(`/api/market/universe/${sym}`, { method: 'DELETE' }),
  /* Signals */
  getSignals:    (limit=20)    => request(`/api/signals?limit=${limit}`),
  /* Risk */
  getRiskStatus: ()            => request('/api/risk/status'),
  /* Backtest */
  runBacktest:   (params)      => request(`/api/backtest/run?symbol=${params.symbol}&train_months=${params.trainMonths}&test_months=${params.testMonths}`),
  /* Sentiment */
  getSentiment:  (sym)         => request(`/api/sentiment/${sym}`),
  getSentimentAll: ()          => request('/api/sentiment/all'),
}

export default api
