import { useMemo } from 'react'
import { nextFeedItem } from '../data/players'

export function Ticker() {
  const items = useMemo(() => Array.from({ length: 10 }, nextFeedItem), [])
  const row = (p: string) =>
    items.map((it) => (
      <span key={p + it.id} className="ticker-item">
        <span style={{ color: 'var(--yolk)', fontFamily: 'var(--body)', fontWeight: 900 }}>{it.who}</span>
        <span className="sql" style={{ fontSize: 13.5 }}>
          <span style={{ color: '#6ee7a8', fontWeight: 800 }}>where</span> {it.sql}
        </span>
        <span style={{ color: it.rows === 0 ? 'var(--chilli)' : '#b9afff' }}>→ {it.rows} rows</span>
      </span>
    ))
  return (
    <div className="ticker" aria-hidden>
      <div className="ticker-track">
        {row('a')}
        {row('b')}
      </div>
    </div>
  )
}
