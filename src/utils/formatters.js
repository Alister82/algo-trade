/**
 * formatters.js — Centralized number/date formatting utilities
 */

export const fmt = {
  /** Format a price to N decimal places with locale separator */
  price: (v, decimals = 2) => {
    if (v == null || isNaN(v)) return '--'
    return Number(v).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  },

  /** Format as $ amount */
  dollar: (v, decimals = 2) => {
    if (v == null || isNaN(v)) return '--'
    const abs = Math.abs(Number(v))
    const str = abs.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    return v < 0 ? `-$${str}` : `$${str}`
  },

  /** Format as signed $ amount (+$1,234.56) */
  signedDollar: (v, decimals = 2) => {
    if (v == null || isNaN(v)) return '--'
    const abs = Math.abs(Number(v))
    const str = abs.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    return v >= 0 ? `+$${str}` : `-$${str}`
  },

  /** Format percentage (+1.23%) */
  pct: (v, decimals = 2) => {
    if (v == null || isNaN(v)) return '--'
    const n = Number(v)
    return `${n >= 0 ? '+' : ''}${n.toFixed(decimals)}%`
  },

  /** Format unsigned percentage */
  pctAbs: (v, decimals = 2) => {
    if (v == null || isNaN(v)) return '--'
    return `${Math.abs(Number(v)).toFixed(decimals)}%`
  },

  /** Compact notation: 1.2M, 4.5k */
  compact: (v) => {
    if (v == null || isNaN(v)) return '--'
    return Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
  },

  /** Format ratio to N decimals */
  ratio: (v, decimals = 2) => {
    if (v == null || isNaN(v)) return '--'
    return Number(v).toFixed(decimals)
  },

  /** Format time HH:MM:SS */
  time: (date = new Date(), hour12 = false) => {
    return date.toLocaleTimeString('en-US', { hour12, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  },

  /** Format date MMM DD */
  date: (date = new Date()) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  },

  /** Format ISO string to readable */
  dateTime: (iso) => {
    if (!iso) return '--'
    const d = new Date(iso)
    return `${fmt.date(d)} ${fmt.time(d)}`
  },
}

export default fmt
