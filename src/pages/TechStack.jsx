import { useState } from 'react'
import { ChevronDown, ChevronRight, Folder, File } from 'lucide-react'

const TREE = [
  { name: 'algo_trading_bot/', type: 'dir', children: [
    { name: 'data/', type: 'dir', children: [
      { name: 'ingestion/', type: 'dir', children: [
        { name: 'market_data.py', type: 'file', desc: 'Async real-time market data pipeline' },
        { name: 'forex_feed.py', type: 'file', desc: 'OANDA/Dukascopy WebSocket feed' },
        { name: 'macro_data.py', type: 'file', desc: 'FRED, economic calendar' },
      ]},
    ]},
    { name: 'features/', type: 'dir', children: [
      { name: 'technical_indicators.py', type: 'file', desc: '80+ TA features' },
      { name: 'sentiment_features.py', type: 'file', desc: 'NLP sentiment scores' },
    ]},
    { name: 'models/', type: 'dir', children: [
      { name: 'lstm_predictor.py', type: 'file', desc: 'BiLSTM + Self-Attention (PyTorch)' },
      { name: 'rl_environment.py', type: 'file', desc: 'Custom Gymnasium trading env' },
      { name: 'rl_agent.py', type: 'file', desc: 'PPO agent training loop' },
      { name: 'ensemble.py', type: 'file', desc: 'Model voting / weighting' },
    ]},
    { name: 'risk/', type: 'dir', children: [
      { name: 'risk_engine.py', type: 'file', desc: 'Core risk management' },
      { name: 'position_sizing.py', type: 'file', desc: 'Kelly Criterion' },
    ]},
    { name: 'execution/', type: 'dir', children: [
      { name: 'broker_interface.py', type: 'file', desc: 'MT5 + Alpaca + IBKR' },
    ]},
    { name: 'backtesting/', type: 'dir', children: [
      { name: 'walk_forward.py', type: 'file', desc: 'Walk-Forward Optimization' },
      { name: 'reporting.py', type: 'file', desc: 'QuantStats tearsheet' },
    ]},
    { name: 'sentiment/', type: 'dir', children: [
      { name: 'nlp_engine.py', type: 'file', desc: 'FinBERT sentiment pipeline' },
    ]},
    { name: 'backend/', type: 'dir', children: [
      { name: 'main.py', type: 'file', desc: 'FastAPI application' },
      { name: 'websocket.py', type: 'file', desc: 'Real-time WebSocket' },
    ]},
    { name: 'requirements.txt', type: 'file', desc: 'All Python dependencies' },
    { name: 'docker-compose.yml', type: 'file', desc: 'Docker setup' },
  ]},
]

function TreeNode({ node, depth = 0, color }) {
  const [open, setOpen] = useState(depth < 2)
  const isDir = node.type === 'dir'
  return (
    <div>
      <div onClick={() => isDir && setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', paddingLeft: `${depth * 16 + 8}px`, borderRadius: 'var(--radius-sm)', cursor: isDir ? 'pointer' : 'default', transition: 'background var(--transition-fast)' }}
        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        {isDir ? (open ? <ChevronDown size={11} color="var(--text-muted)" /> : <ChevronRight size={11} color="var(--text-muted)" />) : <span style={{ width: 11 }} />}
        {isDir ? <Folder size={13} color={color} /> : <File size={13} color="var(--text-muted)" />}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: isDir ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: isDir ? 600 : 400 }}>{node.name}</span>
        {!isDir && node.desc && <span style={{ fontSize: '10px', color: 'var(--text-dim)', marginLeft: 6 }}>— {node.desc}</span>}
      </div>
      {isDir && open && node.children?.map((child, i) => <TreeNode key={i} node={child} depth={depth + 1} color={color} />)}
    </div>
  )
}

const DEPS = `# Core
pandas==2.2.0  numpy==1.26.4  scikit-learn==1.4.0

# Deep Learning
torch==2.3.0  transformers==4.40.0
stable-baselines3==2.3.0  gymnasium==0.29.1

# Technical Analysis
ta==0.11.0  ta-lib==0.4.28  pandas-ta==0.3.14b

# Broker APIs
alpaca-py==0.20.0  MetaTrader5==5.0.4424
oandapyV20==0.7.2  yfinance==0.2.40

# Backend
fastapi==0.111.0  uvicorn==0.30.0  websockets==12.0

# Database
psycopg2-binary==2.9.9  redis==5.0.4

# Analytics
quantstats==0.0.62  shap==0.45.1`

export default function TechStack() {
  return (
    <div className="animate-fadein">
      <div className="page-header">
        <div className="page-eyebrow" style={{ color: 'var(--accent-cyan)' }}>⬡ STACK</div>
        <h1 className="page-title">Tech Stack & Project Structure</h1>
        <p className="page-subtitle">Complete project directory, dependencies, and deployment setup for a production-grade algorithmic trading system.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 'var(--sp-5)' }}>
        <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>Project Directory</div>
          <div style={{ background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', padding: 'var(--sp-3)', maxHeight: 480, overflowY: 'auto' }}>
            {TREE.map((node, i) => <TreeNode key={i} node={node} color="var(--accent-cyan)" />)}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
          <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>requirements.txt</div>
            <pre className="code-block" style={{ fontSize: '11px', lineHeight: 1.7, maxHeight: 220, overflowY: 'auto' }}>{DEPS}</pre>
          </div>
          <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>5-Layer Architecture</div>
            {[
              { layer: 'Layer 1 — Data', tech: 'WebSocket, REST APIs, Kafka', color: 'var(--accent-orange)' },
              { layer: 'Layer 2 — Features', tech: 'TA-Lib, Pandas, NumPy', color: 'var(--accent-purple)' },
              { layer: 'Layer 3 — AI Core', tech: 'PyTorch, Stable-Baselines3', color: 'var(--accent-cyan)' },
              { layer: 'Layer 4 — Risk', tech: 'Custom Python, Zipline', color: 'var(--accent-green)' },
              { layer: 'Layer 5 — UI/API', tech: 'React, FastAPI, MetaTrader5', color: 'var(--accent-gold)' },
            ].map(l => (
              <div key={l.layer} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: 'var(--text-sm)', color: l.color, fontWeight: 600 }}>{l.layer}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>{l.tech}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
