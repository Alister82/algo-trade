/**
 * components/common/CodeBlock.jsx
 * Syntax-highlighted code display with copy button
 */
import { useState } from 'react'
import { Copy, Check } from 'lucide-react'

export default function CodeBlock({ code = '', language = 'python', maxHeight = 400, title }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }

  return (
    <div style={{
      background:   'var(--bg-surface)',
      border:       '1px solid var(--border-default)',
      borderRadius: 'var(--radius-lg)',
      overflow:     'hidden',
    }}>
      {/* Header bar */}
      <div style={{
        display:        'flex',
        justifyContent: 'space-between',
        alignItems:     'center',
        padding:        '8px 14px',
        borderBottom:   '1px solid var(--border-subtle)',
        background:     'var(--bg-elevated)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Traffic lights */}
          {['#FF5F57', '#FEBC2E', '#28C840'].map(c => (
            <div key={c} style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />
          ))}
          {title && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)', marginLeft: 6 }}>
              {title}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-dim)', textTransform: 'uppercase' }}>
            {language}
          </span>
          <button
            onClick={handleCopy}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: copied ? 'var(--signal-buy)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, fontSize: '11px', transition: 'color var(--transition-base)' }}
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* Code content */}
      <pre style={{
        margin:       0,
        padding:      'var(--sp-4) var(--sp-5)',
        fontFamily:   'var(--font-mono)',
        fontSize:     '12px',
        lineHeight:   1.75,
        color:        'var(--text-secondary)',
        overflowX:    'auto',
        overflowY:    'auto',
        maxHeight,
        whiteSpace:   'pre',
        tabSize:      4,
      }}>
        <code>{code}</code>
      </pre>
    </div>
  )
}
