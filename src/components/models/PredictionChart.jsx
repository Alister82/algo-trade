/**
 * components/models/PredictionChart.jsx
 * Radar chart for model performance dimensions
 */
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts'

export default function PredictionChart({ metrics = {}, color = '#00D4FF' }) {
  const data = [
    { metric: 'Accuracy',  value: metrics.accuracy  ?? 65 },
    { metric: 'Precision', value: metrics.precision ?? 65 },
    { metric: 'Recall',    value: metrics.recall    ?? 65 },
    { metric: 'F1-Score',  value: metrics.f1        ?? 65 },
    { metric: 'Speed',     value: metrics.speed     ?? 85 },
    { metric: 'Stability', value: metrics.stability ?? 75 },
  ]

  return (
    <ResponsiveContainer width="100%" height={200}>
      <RadarChart data={data}>
        <PolarGrid stroke="var(--border-subtle)" />
        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
        <Radar dataKey="value" stroke={color} fill={color} fillOpacity={0.15} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  )
}
