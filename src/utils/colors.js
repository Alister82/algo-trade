/**
 * colors.js — Design system color utilities
 */

export const COLORS = {
  buy:      '#22C55E',
  sell:     '#EF4444',
  hold:     '#F59E0B',
  cyan:     '#00D4FF',
  purple:   '#A259FF',
  gold:     '#FFD700',
  orange:   '#FF6B35',
  green:    '#00FF9F',
  red:      '#FF4B6E',
  textPrimary:   'var(--text-primary)',
  textSecondary: 'var(--text-secondary)',
  textMuted:     'var(--text-muted)',
  bgCard:        'var(--bg-card)',
  bgElevated:    'var(--bg-elevated)',
  border:        'var(--border-default)',
}

/** Return signal color based on action string */
export function signalColor(action) {
  switch (action?.toUpperCase()) {
    case 'BUY':  return COLORS.buy
    case 'SELL': return COLORS.sell
    default:     return COLORS.hold
  }
}

/** Return color for a signed numeric value */
export function pnlColor(value) {
  if (value > 0) return COLORS.buy
  if (value < 0) return COLORS.sell
  return COLORS.hold
}

/** Return color for a confidence score 0–1 */
export function confidenceColor(score) {
  if (score >= 0.80) return COLORS.buy
  if (score >= 0.65) return COLORS.hold
  return COLORS.sell
}

/** Return color for a sentiment score -1 to +1 */
export function sentimentColor(score) {
  if (score > 0.2)  return COLORS.buy
  if (score < -0.2) return COLORS.sell
  return COLORS.hold
}

/** Gradient string for charts */
export const CHART_GRADIENTS = {
  cyan:   ['#00D4FF', '#00D4FF00'],
  purple: ['#A259FF', '#A259FF00'],
  green:  ['#22C55E', '#22C55E00'],
  red:    ['#EF4444', '#EF444400'],
  gold:   ['#FFD700', '#FFD70000'],
}

export default COLORS
