import { useRoomFeed } from '../lib/api'
import { prettyWhere } from './LiveFeed'

// Shown until tonight's room has made a few real queries.
const STARTERS = [
  { player_name: 'try', where_sql: 'slippers = true', rows: 34 },
  { player_name: 'try', where_sql: "hat = 'bucket'", rows: 8 },
  { player_name: 'beware', where_sql: "stall <> 'drinks'", rows: 4 },
  { player_name: 'try', where_sql: "stall IS DISTINCT FROM 'drinks'", rows: 5 },
  { player_name: 'classic', where_sql: "hat = 'bucket' OR hat <> 'bucket'", rows: 64 },
  { player_name: 'trap', where_sql: 'stall = NULL', rows: 0 },
]

export function Ticker() {
  const { items } = useRoomFeed(14)
  const list = items.length >= 4 ? items.map((i) => ({ ...i, where_sql: prettyWhere(i.where_sql) })) : STARTERS
  const row = (p: string) =>
    list.map((it, n) => (
      <span key={p + n} className="ticker-item">
        <span style={{ color: 'var(--yolk)', fontFamily: 'var(--body)', fontWeight: 900 }}>{it.player_name}</span>
        <span className="sql" style={{ fontSize: 13.5 }}>
          <span style={{ color: '#6ee7a8', fontWeight: 800 }}>where</span> {it.where_sql}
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
