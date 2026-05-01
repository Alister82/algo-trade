export default function Roadmap() {
  const phases = [
    { months: 'Months 1–2', title: 'Foundation', color: '#00D4FF', tasks: [
      'Set up dev environment (Python, Docker, TimescaleDB, Redis)',
      'Build data ingestion pipeline for 5+ sources',
      'Historical data: 5yr OHLCV for 50 stocks + 10 forex pairs',
      'Exploratory data analysis (Jupyter notebooks)',
      'Feature engineering: 80+ technical indicators',
    ]},
    { months: 'Months 3–4', title: 'ML Core', color: '#A259FF', tasks: [
      'Train BiLSTM model, achieve >60% directional accuracy',
      'Implement and train Temporal Fusion Transformer',
      'Build custom Gymnasium trading environment',
      'Train PPO agent (1M+ steps on historical data)',
      'Implement ensemble voting mechanism',
    ]},
    { months: 'Months 5–6', title: 'Risk & Execution', color: '#FF6B35', tasks: [
      'Build complete risk engine (ATR-based SL/TP, Kelly sizing)',
      'Integrate MT5 demo for forex paper trading',
      'Integrate Alpaca paper trading for US equities',
      'Human-in-the-loop confirmation system',
      'Telegram bot alert system',
    ]},
    { months: 'Months 7–8', title: 'Backtesting', color: '#FF4B6E', tasks: [
      'Event-driven backtester with realistic transaction costs',
      'Walk-forward optimization (36mo train / 6mo test)',
      'Statistical significance testing vs baselines',
      'Ablation study (LSTM only vs TFT only vs full ensemble)',
      'Performance analysis across market regimes',
    ]},
    { months: 'Months 9–10', title: 'Sentiment & XAI', color: '#FFD700', tasks: [
      'Integrate FinBERT news sentiment pipeline',
      'Reddit/social sentiment integration',
      'Backtest sentiment features vs without',
      'SHAP explainability for every trade',
      'Economic calendar news blackout mechanism',
    ]},
    { months: 'Months 11–12', title: 'Paper & Live', color: '#00FF9F', tasks: [
      'Write research paper (target: Expert Systems with Applications)',
      'Live paper trading for 3 months with real-time tracking',
      'Fine-tune based on live results',
      'Build interactive dashboard (✅ Done!)',
      'Submit paper + thesis chapter',
    ]},
  ]

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-green)' }}>◎ ROADMAP</div>
        <h1 className="page-title">12-Month Development Roadmap</h1>
        <p className="page-subtitle">Realistic, milestone-driven development plan aligned with PhD timeline requirements.</p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
        {phases.map((phase, i) => (
          <div key={i} className="card-elevated" style={{ padding: 0, overflow: 'hidden', borderTop: `2px solid ${phase.color}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 20px', background: `${phase.color}10`, borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: phase.color, fontWeight: 700, letterSpacing: '0.5px', minWidth: 100 }}>{phase.months}</div>
              <div style={{ fontSize: 'var(--text-md)', fontWeight: 700, color: 'var(--text-primary)' }}>{phase.title}</div>
              {i === 5 && <span className="badge badge-live" style={{ marginLeft: 'auto' }}>Current Phase</span>}
            </div>
            <div style={{ padding: '12px 20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 8 }}>
                {phase.tasks.map((task, j) => (
                  <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                    <span style={{ color: phase.color, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>→</span>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{task}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
