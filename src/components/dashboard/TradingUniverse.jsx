import { useState, useEffect } from 'react'
import { Plus, X, Search, Activity } from 'lucide-react'
import { api } from '../../services/api'

export default function TradingUniverse() {
  const [universe, setUniverse] = useState([])
  const [loading, setLoading] = useState(true)
  const [newSymbol, setNewSymbol] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchUniverse()
  }, [])

  const fetchUniverse = async () => {
    try {
      setLoading(true)
      const res = await api.getUniverse()
      setUniverse(res.symbols || [])
      setError(null)
    } catch (err) {
      setError('Failed to load universe')
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!newSymbol.trim()) return
    const sym = newSymbol.trim().toUpperCase()
    try {
      setLoading(true)
      await api.addToUniverse(sym)
      setNewSymbol('')
      await fetchUniverse()
    } catch (err) {
      setError(`Failed to add ${sym}`)
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async (sym) => {
    try {
      setLoading(true)
      await api.removeFromUniverse(sym)
      await fetchUniverse()
    } catch (err) {
      setError(`Failed to remove ${sym}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card-elevated" style={{ padding: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)' }}>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
          Trading Universe
        </div>
        <Activity size={14} color="var(--accent-cyan)" />
      </div>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '8px', marginBottom: 'var(--sp-4)' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
            placeholder="Add ticker (e.g. AAPL)"
            style={{
              width: '100%', padding: '8px 12px 8px 30px',
              background: 'var(--bg-surface)', border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-md)', color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)', fontSize: '12px', outline: 'none'
            }}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !newSymbol.trim()}
          style={{
            background: 'var(--accent-cyan)', color: '#000', border: 'none',
            borderRadius: 'var(--radius-md)', padding: '0 12px', cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: loading ? 0.7 : 1
          }}
        >
          <Plus size={16} />
        </button>
      </form>

      {error && <div style={{ color: 'var(--signal-sell)', fontSize: '11px', marginBottom: '8px' }}>{error}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {loading && universe.length === 0 && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Loading...</div>}
        {universe.map(sym => (
          <div key={sym} style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
            padding: '4px 8px', borderRadius: 'var(--radius-full)',
            fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-primary)'
          }}>
            {sym}
            <button
              onClick={() => handleRemove(sym)}
              disabled={loading}
              style={{
                background: 'transparent', border: 'none', padding: 0, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-muted)'
              }}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {!loading && universe.length === 0 && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No active symbols</div>}
      </div>
    </div>
  )
}
