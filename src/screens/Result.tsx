import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Kopi } from '../art/Kopi'
import { Handcuffs, KayaToast } from '../art/Props'
import { SuspectArt } from '../art/SuspectArt'
import { fmtTime } from '../data/players'
import { fetchLeaderboard } from '../lib/api'
import { drawWinCard, shareText, shareWin, type ShareOutcome } from '../lib/share'
import { STALL_META, SUSPECTS } from '../data/suspects'
import type { GameResult } from './Board'

const CONFETTI = ['#23B26D', '#FFC23D', '#EE4B37', '#8B7CF6', '#4B8FE8', '#fff']

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        x: Math.random() * 100,
        d: 2.2 + Math.random() * 2.4,
        delay: Math.random() * 1.2,
        c: CONFETTI[i % CONFETTI.length],
        r: Math.random() * 360,
        w: 7 + Math.random() * 7,
      })),
    [],
  )
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            left: `${b.x}%`,
            background: b.c,
            width: b.w,
            height: b.w * 0.55,
            animationDuration: `${b.d}s`,
            animationDelay: `${b.delay}s`,
            ['--r' as string]: `${b.r}deg`,
          }}
        />
      ))}
    </div>
  )
}

/** Room rank from the real leaderboard (Postgres view), counting only strictly better runs. */
function useRank(r: GameResult) {
  const [rank, setRank] = useState<string>('…')
  useEffect(() => {
    if (!r.win) return
    fetchLeaderboard()
      .then((rows) => setRank(`#${1 + rows.filter((p) => p.queries < r.queries || (p.queries === r.queries && p.ms < r.ms)).length}`))
      .catch(() => setRank('—'))
  }, [r])
  return rank
}

export function Result({ result, name, onBoard, onAgain }: { result: GameResult; name: string; onBoard: () => void; onAgain: () => void }) {
  const thief = SUSPECTS[result.culpritId]
  const accused = SUSPECTS[result.accusedId]
  const rank = useRank(result)
  const mug = useRef<HTMLDivElement>(null)
  // Pre-draw the share card so the tap goes straight to navigator.share (Safari wants it inside the gesture).
  const [png, setPng] = useState<Blob | null>(null)
  const [shareState, setShareState] = useState<ShareOutcome | null>(null)
  useEffect(() => {
    if (!result.win) return
    const t = setTimeout(() => {
      const art = [...(mug.current?.querySelectorAll('svg') ?? [])] as SVGSVGElement[]
      drawWinCard({ player: name, thief: thief.name, queries: result.queries, time: fmtTime(result.ms), rank, fixed: result.fixed, art })
        .then(setPng)
        .catch(() => setPng(null))
    }, 900)
    return () => clearTimeout(t)
  }, [result, name, thief.name, rank])
  const share = async () => {
    const out = await shareWin(shareText({ thief: thief.name, queries: result.queries, time: fmtTime(result.ms), fixed: result.fixed }), png)
    setShareState(out)
    if (out === 'copied') setTimeout(() => setShareState(null), 2200)
  }

  if (result.win) {
    return (
      <div className="screen result win">
        <Confetti />
        <motion.div className="stamp green result-stamp" initial={{ scale: 3, rotate: 20, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }}>
          Case closed!
        </motion.div>
        <div className="result-hero">
          <Kopi className="result-kopi bob" mood="happy" />
          <motion.div ref={mug} className="mugshot" initial={{ y: 40, opacity: 0, rotate: 6 }} animate={{ y: 0, opacity: 1, rotate: 2 }} transition={{ delay: 0.3, type: 'spring' }}>
            <div className="mugshot-board mono">HPD · #042 · {thief.name.toUpperCase()}</div>
            <SuspectArt s={thief} />
            <div className="mugshot-cuffs"><Handcuffs /></div>
          </motion.div>
          <motion.div className="toast-back" initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: -8 }} transition={{ delay: 0.8, type: 'spring', stiffness: 300 }}>
            <KayaToast />
            <span>toast recovered</span>
          </motion.div>
        </div>
        <h1 className="display result-title">{name} caught {thief.name}!</h1>
        <div className="stats">
          {[
            ['Queries', String(result.queries)],
            ['Time', fmtTime(result.ms)],
            ['Room rank', rank],
          ].map(([k, v], i) => (
            <motion.div key={k} className="stat-card card" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 + i * 0.12 }}>
              <small>{k}</small>
              <b className="display">{v}</b>
            </motion.div>
          ))}
        </div>
        <div className="badges">
          {result.fixed ? (
            <span className="badge-chip null">👻 Bitten by NULL · saved by IS DISTINCT FROM</span>
          ) : (
            <span className="badge-chip green">🧠 NULL-proof: never fooled</span>
          )}
          {result.queries <= 5 && <span className="badge-chip yolk">⚡ Efficient WHERE-er</span>}
        </div>
        <div className="result-cta">
          <button className="btn" onClick={share} aria-live="polite">
            {shareState === 'copied' ? 'Copied! Paste it anywhere ✓' : shareState === 'failed' ? 'Couldn’t share 😕' : '📣 Share my win'}
          </button>
          <button className="btn yolk" onClick={onBoard}>See leaderboard →</button>
          <button className="btn ghost" onClick={onAgain}>New case</button>
        </div>
      </div>
    )
  }

  return (
    <div className="screen result lose">
      <motion.div className="stamp result-stamp" initial={{ scale: 3, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 5, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 14 }}>
        Wrong suspect!
      </motion.div>
      <div className="lose-scene">
        <motion.div className="lose-accused" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
          <SuspectArt s={accused} />
          <div className="alibi">“I was at the {accused.stall ? STALL_META[accused.stall].label.toLowerCase() + ' stall' : 'toilet'} lah!”</div>
        </motion.div>
        <motion.div className="sneak" initial={{ x: 0 }} animate={{ x: [0, 0, 260] }} transition={{ duration: 4.5, times: [0, 0.55, 1], repeat: Infinity, repeatDelay: 0.8 }}>
          <div className="sneak-bob">
            <SuspectArt s={thief} bg={false} />
            <KayaToast className="sneak-toast" />
          </div>
        </motion.div>
      </div>
      <h1 className="display result-title">{thief.name} got away with the toast.</h1>
      {result.nullBitten ? (
        <div className="lose-explain card">
          <p>
            Their stall was <b className="mono nullword">NULL</b>. Your <span className="mono">stall &lt;&gt; 'drinks'</span> returned <b>NULL</b> for them, not TRUE, so WHERE dropped them without a word.
          </p>
          <p className="mono" style={{ fontSize: 13 }}>
            ✅ <span style={{ color: 'var(--pandan-d)' }}>stall IS DISTINCT FROM 'drinks'</span> would have kept them.
          </p>
        </div>
      ) : (
        <div className="lose-explain card"><p>One of your WHEREs knocked out the real thief. Read the clues again — AND vs OR matters.</p></div>
      )}
      <div className="result-cta">
        <button className="btn" onClick={onAgain}>Reopen the case</button>
        <button className="btn ghost" onClick={onBoard}>Leaderboard</button>
      </div>
    </div>
  )
}
