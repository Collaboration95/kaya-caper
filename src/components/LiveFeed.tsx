import { AnimatePresence, motion } from 'framer-motion'
import { useRoomFeed, type FeedRow } from '../lib/api'

type Mood = 'null' | 'clown' | 'zero' | 'safe' | 'one'

const MOOD: Record<Mood, { tag: string; bg: string; fg: string }> = {
  null: { tag: 'NULL trap 👻', bg: 'var(--null-l)', fg: 'var(--null-d)' },
  safe: { tag: 'NULL-safe 🧠', bg: 'var(--pandan-l)', fg: 'var(--pandan-d)' },
  clown: { tag: 'OR moment 🤡', bg: '#ffe1dc', fg: 'var(--chilli-d)' },
  zero: { tag: '0 rows 😱', bg: '#fff2cc', fg: '#8a5a00' },
  one: { tag: 'one left ☝', bg: 'var(--yolk)', fg: 'var(--ink)' },
}

/** Pretty-print the server's fully parenthesised WHERE: drop the outer parens. */
export const prettyWhere = (sql: string) => sql.replace(/^\((.*)\)$/, '$1').replace(/\(([a-z_]+ [^()]+)\)/g, '$1')

export function moodOf(r: Pick<FeedRow, 'where_sql' | 'rows'>): Mood | null {
  const w = r.where_sql
  if (/IS DISTINCT FROM|IS NULL/.test(w)) return 'safe'
  if (r.rows === 0) return 'zero'
  if (/stall <> |NOT \(stall = /.test(w)) return 'null'
  if (/ OR /.test(w) && r.rows >= 30) return 'clown'
  if (r.rows === 1) return 'one'
  return null
}

export function LiveFeed({ max = 6, title = true }: { max?: number; title?: boolean }) {
  const { items, ready } = useRoomFeed(max)
  return (
    <div className="feed">
      {title && (
        <div className="feed-head">
          <span className="live-dot" />
          <span className="eyebrow" style={{ color: 'var(--ink)' }}>Room feed · Supabase Realtime</span>
        </div>
      )}
      <div className="feed-list">
        {ready && items.length === 0 && <div className="feed-empty">No queries yet tonight. Yours will be the first one here.</div>}
        <AnimatePresence initial={false}>
          {items.map((it) => {
            const mood = moodOf(it)
            return (
              <motion.div
                key={it.id}
                layout
                className="feed-item"
                initial={{ opacity: 0, x: -24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              >
                <div className="feed-who">
                  <b>{it.player_name}</b>
                  <span className="feed-rows">{it.rows} {it.rows === 1 ? 'row' : 'rows'}</span>
                </div>
                <div className="sql" style={{ fontSize: 12.5 }}>
                  <span className="kw">where</span> {prettyWhere(it.where_sql)}
                </div>
                {mood && (
                  <span className="feed-tag" style={{ background: MOOD[mood].bg, color: MOOD[mood].fg }}>
                    {MOOD[mood].tag}
                  </span>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
