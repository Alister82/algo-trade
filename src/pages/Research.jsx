export default function Research() {
  const sections = [
    { num: '1', title: 'Introduction', color: 'var(--accent-cyan)', content: 'Problem motivation: limitations of rule-based vs ML trading. Research gap: lack of hybrid RL+Transformer systems with adaptive risk. Contributions: novel architecture, adaptive ATR-based SL, XAI interpretability, multi-asset transfer learning.' },
    { num: '2', title: 'Literature Review', color: 'var(--accent-purple)', content: 'Traditional algorithmic trading (Markowitz, Black-Scholes), ML in trading (LSTM, SVM), DRL agents (DQN, A3C, PPO), NLP sentiment in finance, risk management frameworks. Identify gaps your work fills.' },
    { num: '3', title: 'Methodology', color: 'var(--accent-orange)', content: 'System architecture diagram, data pipeline, feature engineering, LSTM + TFT + PPO formulations, reward function derivation, risk engine design, ensemble weighting scheme.' },
    { num: '4', title: 'Experimental Setup', color: 'var(--accent-gold)', content: 'Datasets: S&P 500 (5yr), 10 major forex pairs (5yr). Walk-forward train/test split. Baselines: Buy-and-hold, MACD, standalone LSTM, standalone PPO. Metrics: Sharpe, Sortino, Calmar, Max DD, Win Rate.' },
    { num: '5', title: 'Results & Analysis', color: 'var(--accent-green)', content: 'Performance tables vs baselines. Equity curves. Statistical significance tests (Diebold-Mariano). Ablation study per model component. Feature importance via SHAP. Robustness across regimes.' },
    { num: '6', title: 'Discussion', color: 'var(--accent-red)', content: 'Interpret results vs efficient market hypothesis. Model limitations. Regime dependency. Overfitting discussion and how WFO addresses it. Real-world deployment considerations.' },
    { num: '7', title: 'Conclusion', color: 'var(--accent-cyan)', content: 'Summary of contributions. Performance benchmarks achieved. Future work: options trading, crypto, online/continual learning, live deployment study.' },
  ]

  const novelty = [
    'First to combine TFT + PPO with adaptive ATR-based stop-loss in a unified framework',
    'Novel reward function: combines Sharpe, Calmar, and drawdown in multi-objective optimization',
    'Cross-asset transfer learning: equity pre-training improves forex performance',
    'XAI transparency: SHAP explanations for every trade decision (rare in trading literature)',
    'News blackout mechanism: empirically reduces adverse news-event losses',
    'Walk-forward validated on 5+ years across 2 market crises (COVID-2020, 2022 rate hikes)',
  ]

  const journals = [
    { icon: '📄', name: 'Expert Systems with Applications (Elsevier)', if: 'IF: 8.5', note: 'Highly relevant, ML + Finance' },
    { icon: '📄', name: 'Quantitative Finance (Taylor & Francis)', if: 'IF: 1.8', note: 'Core trading/quant journal' },
    { icon: '📄', name: 'IEEE Transactions on Neural Networks', if: 'IF: 10.4', note: 'If architecture focus' },
    { icon: '📄', name: 'Journal of Financial Economics', if: 'IF: 10.4', note: 'If results are exceptional' },
    { icon: '🎤', name: 'NeurIPS Workshop: ML for Finance', if: '', note: 'Great for early exposure' },
    { icon: '🎤', name: 'ICAIF — ACM International Conf on AI in Finance', if: '', note: 'Best dedicated venue' },
  ]

  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-purple)' }}>◈ RESEARCH</div>
        <h1 className="page-title">PhD Research Paper Guide</h1>
        <p className="page-subtitle">Structure for top-tier journals: Quantitative Finance, Expert Systems with Applications, IEEE Transactions on Neural Networks.</p>
      </div>

      {/* Paper structure */}
      <div className="card-elevated" style={{ padding: 'var(--sp-5)', marginBottom: 'var(--sp-5)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-purple)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>Research Paper Structure</div>
        {sections.map(s => (
          <div key={s.num} style={{ display: 'flex', gap: 16, marginBottom: 12, padding: '14px 16px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', borderLeft: `3px solid ${s.color}` }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800, color: s.color, opacity: 0.5, lineHeight: 1 }}>§{s.num}</div>
            <div>
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: s.color, marginBottom: 6 }}>{s.title}</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{s.content}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)' }}>
        {/* Novelty checklist */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-purple)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Novelty Checklist (What Makes This Publishable)</div>
          {novelty.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 12px', marginBottom: 6, background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)' }}>
              <span style={{ color: 'var(--accent-purple)', fontWeight: 700, flexShrink: 0 }}>✦</span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>{item}</span>
            </div>
          ))}
        </div>
        {/* Target journals */}
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-purple)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Target Journals & Conferences</div>
          {journals.map((j, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, padding: '10px 12px', marginBottom: 6, background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)' }}>
              <span style={{ fontSize: 16 }}>{j.icon}</span>
              <div>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>{j.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>{j.if && <span style={{ color: 'var(--accent-gold)', fontWeight: 600, marginRight: 8 }}>{j.if}</span>}{j.note}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
