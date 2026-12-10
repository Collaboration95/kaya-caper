import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Kopi } from '../art/Kopi'
import { LiveFeed } from '../components/LiveFeed'
import { Logo } from '../components/Logo'
import { fmtTime, LEADERBOARD, randomDetective, type Player } from '../data/players'
import type { GameResult } from './Board'

type Row = Player & { me?: boolean; fresh?: boolean }

const sortRows = (a: Row, b: Row) => a.queries - b.queries || a.ms - b.ms

export function Leaderboard({ name, result, onHome, onAgain }: { name: string; result: GameResult | null; onHome: () => void; onAgain: () => void }) {
  const [rows, setRows] = useState<Row[]>(() => {
    const base: Row[] = [...LEADERBOARD]
    if (result?.win) base.push({ name, queries: result.queries, ms: result.ms, nullBitten: result.nullBitten, me: true })
    return base.sort(sortRows)
  })

  // mock Realtime: other detectives keep closing the case
  useEffect(() => {
    const t = setInterval(() => {
      const p: Row = { name: randomDetective(), queries: 4 + Math.floor(Math.random() * 6), ms: 40_000 + Math.random() * 90_000, nullBitten: Math.random() < 0.8, fresh: true }
      setRows((rs) => [...rs.map((r) => ({ ...r, fresh: false })), p].sort(sortRows).slice(0, 14))
    }, 3800)
    return () => clearInterval(t)
  }, [])

  const solved = 213 + rows.length - LEADERBOARD.length
  const bitten = useMemo(() => Math.round((rows.filter((r) => r.nullBitten).length / rows.length) * 100), [rows])

  return (
    <div className="screen lb">
      <header className="lb-head">
        <button className="back" onClick={onHome}>← home</button>
        <Logo size={30} small stacked={false} />
        <span className="pill"><span className="live-dot" /> realtime</span>
      </header>

      <div className="lb-title">
        <div>
          <div className="eyebrow">Case #042 · tonight’s room</div>
          <h1 className="display" style={{ fontSize: 'clamp(40px, 8vw, 64px)', margin: '4px 0 0' }}>Hall of Detectives</h1>
        </div>
        <div className="lb-stats">
          <div className="stat-card card"><small>solved</small><b className="display">{solved}</b></div>
          <div className="stat-card card null"><small>bitten by NULL</small><b className="display">{bitten}%</b></div>
        </div>
      </div>

      <div className="lb-grid">
        <div className="card lb-table">
          <div className="lb-row lb-th">
            <span>#</span><span>Detective</span><span>Queries</span><span>Time</span>
          </div>
          <AnimatePresence initial={false}>
            {rows.map((r, i) => (
              <motion.div
                layout
                key={r.name + r.ms}
                className={`lb-row ${r.me ? 'me' : ''} ${r.fresh ? 'fresh' : ''} ${i < 3 ? 'top' : ''}`}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                <span className="rank display">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
                <span className="who">
                  {r.name}
                  {r.me && <em>you</em>}
                  {r.fresh && <em className="new">just solved</em>}
                  {r.nullBitten && <span title="bitten by NULL" className="lb-ghost">👻</span>}
                </span>
                <span className="mono q">{r.queries}</span>
                <span className="mono">{fmtTime(r.ms)}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <div className="lb-side">
          <div className="card side-card feed-card big">
            <LiveFeed max={7} />
          </div>
          <div className="lb-cta card">
            <Kopi className="lb-kopi" mood="smug" />
            <div>
              <b>Think you can do it in 4?</b>
              <p>Tip: a single WHERE can chain clues with AND.</p>
              <button className="btn sm" onClick={onAgain}>New case →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
