/**
 * components/models/ModelStatus.jsx
 * Status card for a single AI model (LSTM / TFT / PPO)
 */
import { CheckCircle, Loader } from 'lucide-react'

export default function ModelStatus({ model, selected, onClick }) {
  const Icon = model.icon
  const isTraining = model.status === 'training'

  return (
    <div
      onClick={onClick}
      style={{
        background:   selected ? `${model.color}12` : 'var(--bg-card)',
        border:       `1px solid ${selected ? model.color + '60' : 'var(--border-default)'}`,
        borderRadius: 'var(--radius-lg)',
        padding:      'var(--sp-5)',
        cursor:       'pointer',
        transition:   'all var(--transition-base)',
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
            <div style={{ fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 2 }}>{m.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)', color: model.color, fontWeight: 600 }}>{m.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
