import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { CLUES } from '../data/case'
import { SUSPECTS, THIEF_ID } from '../data/suspects'
import { nullSafe, runAll, tokensToParts, type SqlPart, type Token } from '../sql/engine'
import { ClueCard } from './ClueCard'
import { SqlLine, partsLength } from './SqlLine'
import { SuspectGrid } from './SuspectGrid'
import { useShake } from '../lib/hooks'

type Phase = 'idle' | 'zero' | 'null' | 'fix' | 'cuff' | 'closed'

class Stop extends Error {}

/** Attract mode: plays a whole case by itself so a silent screen recording explains the game. */
export function DemoBoard() {
  const [history, setHistory] = useState<Token[][]>([])
  const [clue, setClue] = useState(-1)
  const [typing, setTyping] = useState<SqlPart[]>([])
  const [reveal, setReveal] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [shakeCls, shake] = useShake()

  useEffect(() => {
    let alive = true
    const wait = (ms: number) =>
      new Promise<void>((res, rej) => setTimeout(() => (alive ? res() : rej(new Stop())), ms))
    const type = async (parts: SqlPart[]) => {
      setTyping(parts)
      const n = partsLength(parts)
      for (let i = 0; i <= n; i++) {
        setReveal(i)
        await wait(48)
      }
    }
    const run = async () => {
      for (;;) {
        let h: Token[][] = []
        setHistory(h)
        setClue(-1)
        setTyping([])
        setReveal(0)
        setPhase('idle')
        await wait(1100)
        for (let i = 0; i < CLUES.length; i++) {
          setClue(i)
          setTyping([])
          await wait(1100)
          await type(tokensToParts(CLUES[i].hint))
          await wait(380)
          h = [...h, CLUES[i].hint]
          setHistory(h)
          await wait(i === 2 ? 1900 : 1500)
        }
        setPhase('zero')
        shake()
        await wait(1900)
        setPhase('null')
        await wait(3400)
        setPhase('fix')
        const fixed = nullSafe(CLUES[2].hint)
        await type(tokensToParts(fixed))
        await wait(400)
        h = h.map((q, i) => (i === 2 ? fixed : q))
        setHistory(h)
        await wait(1300)
        setPhase('cuff')
        await wait(260)
        shake()
        await wait(1900)
        setPhase('closed')
        await wait(3200)
      }
    }
    run().catch((e) => {
      if (!(e instanceof Stop)) throw e
    })
    return () => {
      alive = false
    }
  }, [shake])

  const outcome = useMemo(() => runAll(SUSPECTS, history), [history])
  const glow = useMemo(() => {
    const m = new Map<number, 'null' | 'cuffed'>()
    if (phase === 'null' || phase === 'fix') m.set(THIEF_ID, 'null')
    if (phase === 'cuff' || phase === 'closed') m.set(THIEF_ID, 'cuffed')
    return m
  }, [phase])
  const rows = outcome.survivors.size
  const thief = SUSPECTS[THIEF_ID]

  return (
    <div className="demo card">
      <div className="demo-head">
        <span className="pill" style={{ background: 'var(--yolk)' }}>
          ▶ AUTOPLAY · CASE #042
        </span>
        <motion.div key={rows} className="rowcount" initial={{ scale: 1.5, color: '#EE4B37' }} animate={{ scale: 1, color: rows === 0 ? '#EE4B37' : '#2B1A12' }}>
          <b>{rows}</b>
          <span>{rows === 1 ? 'suspect' : 'suspects'}</span>
        </motion.div>
      </div>

      <div className="demo-clue">
        <AnimatePresence mode="wait">
          {phase === 'idle' && clue >= 0 ? (
            <ClueCard key={clue} clue={CLUES[clue]} compact />
          ) : phase === 'idle' ? (
            <motion.div key="start" className="demo-banner" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              🍞 Someone stole the <b>last kaya toast</b>. 64 suspects.
            </motion.div>
          ) : phase === 'zero' ? (
            <motion.div key="zero" className="demo-banner" style={{ background: '#ffe1dc' }} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              😱 <b>0 rows?!</b> Everyone’s innocent… but the toast is gone.
            </motion.div>
          ) : phase === 'null' || phase === 'fix' ? (
            <motion.div key="null" className="demo-banner null" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              👻 {thief.name}’s stall was <b className="mono">NULL</b>. <span className="mono">NULL &lt;&gt; 'drinks'</span> is NULL, not TRUE, so WHERE dropped them.
            </motion.div>
          ) : (
            <motion.div key="caught" className="demo-banner" style={{ background: 'var(--pandan-l)' }} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              🔒 Caught <b>{thief.name}</b> with <span className="mono">IS DISTINCT FROM</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className={`demo-grid-wrap ${shakeCls}`}>
        <SuspectGrid suspects={SUSPECTS} survivors={outcome.survivors} glow={glow} />
        <AnimatePresence>
          {phase === 'zero' && (
            <motion.div className="grid-stamp" initial={{ scale: 3, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: -12, opacity: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}>
              <div className="stamp" style={{ fontSize: 'clamp(30px, 7vw, 54px)' }}>0 rows</div>
            </motion.div>
          )}
          {phase === 'closed' && (
            <motion.div className="grid-stamp" initial={{ scale: 3, rotate: 25, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}>
              <div className="stamp green" style={{ fontSize: 'clamp(28px, 6.4vw, 50px)' }}>Case closed!</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="demo-console dark">
        <div className="demo-log">
          {history.map((q, i) => (
            <div key={i} className="demo-log-line">
              <span className="qn">#{i + 1}</span>
              <SqlLine parts={tokensToParts(q)} prefix={false} strike={phase === 'fix' && i === 2} />
              <span className="demo-log-rows">{outcome.rowsAfter[i]} rows</span>
            </div>
          ))}
        </div>
        {(phase === 'idle' || phase === 'fix') && typing.length > 0 && (
          <SqlLine parts={typing} reveal={reveal} caret />
        )}
      </div>
    </div>
  )
}
