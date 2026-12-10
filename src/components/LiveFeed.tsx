import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { nextFeedItem, type FeedItem } from '../data/players'

const MOOD: Record<NonNullable<FeedItem['mood']>, { tag: string; bg: string; fg: string }> = {
  null: { tag: 'NULL-bitten 👻', bg: 'var(--null-l)', fg: 'var(--null-d)' },
  clown: { tag: 'OR moment 🤡', bg: '#ffe1dc', fg: 'var(--chilli-d)' },
  win: { tag: 'caught! 🔒', bg: 'var(--pandan-l)', fg: 'var(--pandan-d)' },
  zero: { tag: '0 rows 😱', bg: '#fff2cc', fg: '#8a5a00' },
}

export function useFeed(max = 6, every = 2200) {
  const [items, setItems] = useState<FeedItem[]>(() => Array.from({ length: 4 }, nextFeedItem))
  useEffect(() => {
    const t = setInterval(() => setItems((xs) => [nextFeedItem(), ...xs].slice(0, max)), every + Math.random() * 800)
    return () => clearInterval(t)
  }, [max, every])
  return items
}

export function LiveFeed({ max = 6, title = true }: { max?: number; title?: boolean }) {
  const items = useFeed(max)
  return (
    <div className="feed">
      {title && (
        <div className="feed-head">
          <span className="live-dot" />
          <span className="eyebrow" style={{ color: 'var(--ink)' }}>Room feed · realtime</span>
        </div>
      )}
      <div className="feed-list">
        <AnimatePresence initial={false}>
          {items.map((it) => (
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
                <b>{it.who}</b>
                <span className="feed-rows">{it.rows} rows</span>
              </div>
              <div className="sql" style={{ fontSize: 12.5 }}>
                <span className="kw">where</span> {it.sql}
              </div>
              {it.mood && (
                <span className="feed-tag" style={{ background: MOOD[it.mood].bg, color: MOOD[it.mood].fg }}>
                  {MOOD[it.mood].tag}
                </span>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}
