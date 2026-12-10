import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Kopi } from '../art/Kopi'
import { LiveFeed } from '../components/LiveFeed'
import { Logo } from '../components/Logo'
import { fmtTime } from '../data/players'
import { fetchLeaderboard, fetchStats, supabase, usePresenceCount, useSolveStream, type BoardRow } from '../lib/api'

export function Leaderboard({ onHome, onAgain }: { onHome: () => void; onAgain: () => void }) {
  const [rows, setRows] = useState<BoardRow[] | null>(null)
  const [stats, setStats] = useState({ solved: 0, bitten: 0 })
  const [me, setMe] = useState<string | null>(null)
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const known = useRef<Map<string, string>>(new Map())
  const live = usePresenceCount('leaderboard')

  const load = useCallback(async () => {
    try {
      const [board, st] = await Promise.all([fetchLeaderboard(), fetchStats()])
      // flash rows that are new or improved since the last load
      const changed = new Set<string>()
      for (const r of board) {
        const sig = `${r.queries}:${r.ms}`
        if (known.current.size && known.current.get(r.user_id) !== sig) changed.add(r.user_id)
        known.current.set(r.user_id, sig)
      }
      setRows(board)
      setStats(st)
      setFresh(changed)
    } catch {
      setRows((r) => r ?? [])
    }
  }, [])

  useEffect(() => {
    load()
    supabase.auth.getSession().then(({ data }) => setMe(data.session?.user.id ?? null))
  }, [load])
  useSolveStream(load)

  return (
    <div className="screen lb">
      <header className="lb-head">
        <button className="back" onClick={onHome}>← home</button>
        <Logo size={30} small stacked={false} />
        <span className="pill"><span className="live-dot" /> {live} live</span>
      </header>

      <div className="lb-title">
        <div>
          <div className="eyebrow">Case #042 · tonight’s room</div>
          <h1 className="display" style={{ fontSize: 'clamp(40px, 8vw, 64px)', margin: '4px 0 0' }}>Hall of Detectives</h1>
        </div>
        <div className="lb-stats">
          <div className="stat-card card"><small>solved</small><b className="display">{stats.solved}</b></div>
          <div className="stat-card card null"><small>bitten by NULL</small><b className="display">{stats.bitten}%</b></div>
        </div>
      </div>

      {rows && rows.length > 0 && (
        <button className="peek-challenge lb-challenge" onClick={onAgain}>
          <span>
            🎯 <b>Challenge:</b> beat {rows[0].player_name}’s <b>{rows[0].queries} queries</b> in {fmtTime(rows[0].ms)}
          </span>
          <span className="peek-go">Play →</span>
        </button>
      )}

      <div className="lb-grid">
        <div className="card lb-table">
          <div className="lb-row lb-th">
            <span>#</span><span>Detective</span><span>Queries</span><span>Time</span>
          </div>
          {rows === null && <div className="lb-empty">Loading the case files…</div>}
          {rows?.length === 0 && (
            <div className="lb-empty">
              <Kopi className="lb-kopi" mood="normal" />
              <span>Nobody has cracked case #042 yet. First cuffs get the top spot.</span>
            </div>
          )}
          <AnimatePresence initial={false}>
            {rows?.map((r, i) => (
              <motion.div
                layout
                key={r.user_id}
                className={`lb-row ${r.user_id === me ? 'me' : ''} ${fresh.has(r.user_id) ? 'fresh' : ''} ${i < 3 ? 'top' : ''}`}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              >
                <span className="rank display">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
                <span className="who">
                  {r.player_name}
                  {r.user_id === me && <em>you</em>}
                  {fresh.has(r.user_id) && r.user_id !== me && <em className="new">just solved</em>}
                  {r.null_bitten && <span title="bitten by NULL, then fixed it" className="lb-ghost">👻</span>}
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
              <b>Think you can do it in fewer?</b>
              <p>Tip: one WHERE can chain clues with AND. Ranked by queries, then time.</p>
              <button className="btn sm" onClick={onAgain}>New case →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
