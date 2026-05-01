import { useState, useEffect } from 'react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { BrainCircuit, Cpu, Layers, Activity, RefreshCw, CheckCircle, Loader, AlertCircle } from 'lucide-react'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)', padding: '10px 14px', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => <div key={i} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></div>)}
    </div>
  )
}

const MODEL_CONFIGS = [
  {
    id: 'lstm', name: 'AttentionLSTM', role: 'Price Direction Forecaster',
    color: '#00D4FF', icon: BrainCircuit,
    architecture: '3-layer Bidirectional LSTM → Self-Attention → Dense → Softmax',
    input: '60-candle window × 80 features', output: 'Buy / Hold / Sell (probability)',
    status: 'active', accuracy: 67.3, epoch: 142, loss: 0.284,
    metrics: { accuracy: 67.3, precision: 71.2, recall: 64.8, f1: 67.8 },
    paper: 'Hochreiter & Schmidhuber, 1997 + Vaswani et al. Attention',
  },
  {
    id: 'tft', name: 'Temporal Fusion Transformer', role: 'Multi-Horizon Forecaster',
    color: '#A259FF', icon: Layers,
    architecture: 'GRN + Variable Selection + Multi-head Self-Attention',
    input: 'Static meta + past OHLCV + economic calendar', output: 'Quantile forecasts (P10/P50/P90)',
    status: 'active', accuracy: 71.8, epoch: 88, loss: 0.221,
    metrics: { accuracy: 71.8, precision: 74.5, recall: 70.1, f1: 72.2 },
    paper: 'Lim et al., 2021 — Temporal Fusion Transformers for Interpretable Multi-horizon Time Series Forecasting',
  },
  {
    id: 'ppo', name: 'PPO Reinforcement Agent', role: 'Trade Decision Maker',
    color: '#00FF9F', icon: Cpu,
    architecture: 'Actor-Critic with CNN feature extractor + MLP numerical head',
    input: 'Market state: portfolio, positions, feature vector, P&L', output: 'Buy X%, Sell X%, Hold, Close',
    status: 'training', accuracy: 58.4, epoch: 1_240_000, loss: 0.418,
    metrics: { accuracy: 58.4, sharpe: 1.72, calmar: 1.14, maxDD: -8.3 },
    paper: 'Schulman et al., 2017 — Proximal Policy Optimization Algorithms',
  },
]

function ModelCard({ model, selected, onClick }) {
  const Icon = model.icon
  const isTraining = model.status === 'training'
  return (
    <div
      onClick={onClick}
      style={{
        background: selected ? `${model.color}12` : 'var(--bg-card)',
        border: `1px solid ${selected ? model.color + '60' : 'var(--border-default)'}`,
        borderRadius: 'var(--radius-lg)', padding: 'var(--sp-5)',
        cursor: 'pointer', transition: 'all var(--transition-base)',
      }}
      onMouseEnter={e => { if (!selected) e.currentTarget.style.borderColor = 'var(--border-strong)' }}
      onMouseLeave={e => { if (!selected) e.currentTarget.style.borderColor = 'var(--border-default)' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: `${model.color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} color={model.color} />
          </div>
          <div>
            <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--text-primary)' }}>{model.name}</div>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{model.role}</div>
          </div>
        </div>
        {isTraining
          ? <Loader size={14} color={model.color} style={{ animation: 'spin 1s linear infinite' }} />
          : <CheckCircle size={14} color="var(--signal-buy)" />
        }
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {[
          { label: 'Accuracy', value: `${model.accuracy}%` },
          { label: isTraining ? 'Steps' : 'Epochs', value: isTraining ? `${(model.epoch / 1000).toFixed(0)}k` : model.epoch },
          { label: 'Loss', value: model.loss },
          { label: 'Status', value: isTraining ? '🔄 Training' : '✅ Active' },
        ].map(m => (
          <div key={m.label}>
            <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{m.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', color: model.color, fontWeight: 600 }}>{m.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function FeatureImportance() {
  const features = [
    { name: 'RSI_14', importance: 8.4 },
    { name: 'MACD_diff', importance: 7.9 },
    { name: 'ATR_14', importance: 7.2 },
    { name: 'EMA_crossover', importance: 6.8 },
    { name: 'Sentiment', importance: 6.1 },
    { name: 'BB_width', importance: 5.7 },
    { name: 'Vol_regime', importance: 5.3 },
    { name: 'OBV', importance: 4.9 },
    { name: 'Stoch_K', importance: 4.6 },
    { name: 'ADX', importance: 4.2 },
  ]
  return (
    <div>
      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>
        SHAP Feature Importance (Top 10)
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={features} layout="vertical" margin={{ left: 10, right: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--text-dim)' }} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} width={90} />
          <Tooltip content={<ChartTooltip />} />
          <Bar dataKey="importance" name="SHAP Score" fill="var(--accent-cyan)" radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function Models() {
  const [selected, setSelected] = useState('tft')
  const model = MODEL_CONFIGS.find(m => m.id === selected)

  const radarData = [
    { metric: 'Accuracy', value: model.metrics.accuracy ?? 0 },
    { metric: 'Precision', value: model.metrics.precision ?? 60 },
    { metric: 'Recall', value: model.metrics.recall ?? 60 },
    { metric: 'F1-Score', value: model.metrics.f1 ?? 60 },
    { metric: 'Speed', value: 88 },
    { metric: 'Stability', value: 75 },
  ]

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-purple)' }}>◎ MODELS</div>
        <h1 className="page-title">AI/ML Models — Signal Generation</h1>
        <p className="page-subtitle">3-model ensemble: LSTM for sequence memory, TFT for multi-horizon forecasting, PPO for autonomous trade decisions.</p>
      </div>

      {/* Model cards */}
      <div className="grid grid-3 gap-4" style={{ marginBottom: 'var(--sp-6)' }}>
        {MODEL_CONFIGS.map(m => (
          <ModelCard key={m.id} model={m} selected={selected === m.id} onClick={() => setSelected(m.id)} />
        ))}
      </div>

      {/* Selected model detail */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-4)', marginBottom: 'var(--sp-4)' }}>
        {/* Architecture */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: model.color, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>{model.name} — Architecture</div>
          {[
            { label: 'Architecture', value: model.architecture },
            { label: 'Input Shape', value: model.input },
            { label: 'Output', value: model.output },
            { label: 'Reference', value: model.paper },
          ].map(item => (
            <div key={item.label} style={{ marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 5 }}>{item.label}</div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item.value}</div>
            </div>
          ))}
        </div>

        {/* Radar + metrics */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: model.color, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 12 }}>Performance Radar</div>
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="var(--border-subtle)" />
              <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
              <Radar dataKey="value" stroke={model.color} fill={model.color} fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
            {Object.entries(model.metrics).map(([k, v]) => (
              <div key={k} style={{ background: 'var(--bg-surface)', padding: '8px 12px', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>{k.replace(/([A-Z])/g, ' $1')}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-md)', color: model.color, fontWeight: 700 }}>{v}{typeof v === 'number' && v > 1 ? '%' : ''}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature importance */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
        <FeatureImportance />
      </div>

      {/* Ensemble logic */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)', marginTop: 'var(--sp-4)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>Ensemble Voting Weights</div>
        <div style={{ display: 'flex', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          {[
            { model: 'LSTM', weight: 0.25, color: '#00D4FF' },
            { model: 'TFT', weight: 0.45, color: '#A259FF' },
            { model: 'PPO', weight: 0.30, color: '#00FF9F' },
          ].map(e => (
            <div key={e.model} style={{ flex: 1, minWidth: 180, background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: 'var(--sp-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: e.color }}>{e.model}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', color: 'var(--text-primary)', fontWeight: 700 }}>{(e.weight * 100).toFixed(0)}%</span>
              </div>
              <div style={{ height: 6, background: 'var(--bg-overlay)', borderRadius: 3 }}>
                <div style={{ width: `${e.weight * 100}%`, height: '100%', background: e.color, borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 14 }}>
          TFT receives highest weight due to its multi-horizon quantile forecasting capability and superior F1 score on validation data.
          Weights are re-calibrated monthly via Bayesian optimization.
        </p>
      </div>
    </div>
  )
}
