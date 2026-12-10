import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Kopi } from '../art/Kopi'
import { AccuseOverlay } from '../components/AccuseOverlay'
import { ClueCard } from '../components/ClueCard'
import { Dossier } from '../components/Dossier'
import { LiveFeed } from '../components/LiveFeed'
import { Logo } from '../components/Logo'
import { NullReveal } from '../components/NullReveal'
import { QueryBuilder } from '../components/QueryBuilder'
import { SqlLine } from '../components/SqlLine'
import { SuspectGrid } from '../components/SuspectGrid'
import { CASE, CLUE_INTERVAL_MS, CLUES } from '../data/case'
import { fmtTime } from '../data/players'
import { SUSPECTS, THIEF_ID } from '../data/suspects'
import { useNow, useShake } from '../lib/hooks'
import { nullSafe, runAll, tokensToParts, type Token } from '../sql/engine'

export interface GameResult {
  win: boolean
  accusedId: number
  queries: number
  ms: number
  nullBitten: boolean
  fixed: boolean
}

interface LogEntry {
  tokens: Token[]
  replaced?: Token[]
}

export function Board({ name, onFinish }: { name: string; onFinish: (r: GameResult) => void }) {
  const [start] = useState(() => Date.now())
  const [log, setLog] = useState<LogEntry[]>([])
  const [tokens, setTokens] = useState<Token[]>([])
  const [queries, setQueries] = useState(0)
  const [distinct, setDistinct] = useState(false)
  const [reveal, setReveal] = useState<{ q: number } | null>(null)
  const [fixed, setFixed] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [accusing, setAccusing] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [shakeCls, shake] = useShake()
  const endMs = useRef(0)

  const elapsed = useNow(!done, start)
  const clueCount = Math.min(CLUES.length, 1 + Math.floor(elapsed / CLUE_INTERVAL_MS))
  const nextIn = clueCount < CLUES.length ? CLUE_INTERVAL_MS - (elapsed % CLUE_INTERVAL_MS) : 0

  const history = useMemo(() => log.map((l) => l.tokens), [log])
  const outcome = useMemo(() => runAll(SUSPECTS, history), [history])
  const left = outcome.survivors.size
  const thiefDrop = outcome.dropped.get(THIEF_ID)
  const zeroNotNull = left === 0 && log.length > 0 && !thiefDrop?.byNull

  const run = () => {
    if (busy) return
    const next = [...log, { tokens }]
    const res = runAll(SUSPECTS, next.map((l) => l.tokens))
    setLog(next)
    setTokens([])
    setQueries((q) => q + 1)
    setBusy(true)
    setTimeout(() => setBusy(false), 650)
    if (res.survivors.size === 0) {
      shake()
      const d = res.dropped.get(THIEF_ID)
      if (d?.byNull) setTimeout(() => setReveal({ q: d.q }), 900)
    }
  }

  const applyFix = () => {
    if (!reveal) return
    const q = reveal.q
    setLog((l) => l.map((e, i) => (i === q ? { tokens: nullSafe(e.tokens), replaced: e.tokens } : e)))
    setQueries((n) => n + 1)
    setDistinct(true)
    setFixed(true)
    setReveal(null)
  }

  const undo = () => setLog((l) => l.slice(0, -1))

  const accuse = (id: number) => {
    setPicked(null)
    endMs.current = Date.now() - start
    setDone(true)
    setAccusing(id)
  }

  const finish = useCallback(() => {
    if (accusing === null) return
    onFinish({
      win: accusing === THIEF_ID,
      accusedId: accusing,
      queries,
      ms: endMs.current,
      nullBitten: !!thiefDrop?.byNull || fixed,
      fixed,
    })
  }, [accusing, onFinish, queries, thiefDrop, fixed])

  const glow = useMemo(() => {
    const m = new Map<number, 'null' | 'cuffed' | 'pick'>()
    if (reveal) m.set(THIEF_ID, 'null')
    if (picked !== null) m.set(picked, 'pick')
    return m
  }, [reveal, picked])

  const lastSurvivor = left === 1 ? [...outcome.survivors][0] : null
  const clue = CLUES[clueCount - 1]

  return (
    <div className="board-screen">
      <header className="topbar">
        <Logo size={26} small stacked={false} />
        <div className="topbar-mid">
          <span className="pill hide-sm">CASE #{CASE.number} · {CASE.title}</span>
        </div>
        <div className="topbar-stats">
          <span className="stat"><small>time</small><b className="mono">{fmtTime(done ? endMs.current : elapsed)}</b></span>
          <span className="stat"><small>queries</small><b className="mono">{queries}</b></span>
          <span className="pill hide-sm"><span className="live-dot" />48 live</span>
        </div>
      </header>

      <main className="board">
        <section className="board-main">
          <div className="clue-zone">
            <AnimatePresence mode="wait">
              <ClueCard key={clue.id} clue={clue} />
            </AnimatePresence>
            <div className="clue-meta">
              <div className="clue-dots">
                {CLUES.map((c, i) => (
                  <span key={c.id} className={`clue-dot ${i < clueCount ? 'on' : ''}`} title={c.text}>{i < clueCount ? c.emoji : '?'}</span>
                ))}
              </div>
              {nextIn > 0 ? (
                <div className="next-clue">
                  next clue <b className="mono">{Math.ceil(nextIn / 1000)}s</b>
                  <div className="bar"><div className="bar-fill" style={{ width: `${100 - (nextIn / CLUE_INTERVAL_MS) * 100}%` }} /></div>
                </div>
              ) : (
                <div className="next-clue">all witnesses heard ✓</div>
              )}
            </div>
          </div>

          <div className="status-row">
            <motion.div key={left} className="rowcount big" initial={{ scale: 1.4 }} animate={{ scale: 1 }}>
              <b style={{ color: left === 0 ? 'var(--chilli)' : undefined }}>{left}</b>
              <span>of 64 suspects left</span>
            </motion.div>
            {log.length > 0 && (
              <button className="chip" style={{ fontSize: 12, padding: '5px 10px' }} onClick={undo}>↶ undo #{log.length}</button>
            )}
          </div>

          <div className={`grid-wrap ${shakeCls}`}>
            <SuspectGrid suspects={SUSPECTS} survivors={outcome.survivors} glow={glow} onPick={setPicked} />
            <AnimatePresence>
              {zeroNotNull && (
                <motion.div className="grid-toast" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
                  <b>0 rows.</b> That query cleared everyone — including the thief.
                  <button className="btn sm yolk" onClick={undo}>↶ Undo</button>
                </motion.div>
              )}
              {lastSurvivor !== null && accusing === null && (
                <div className="accuse-cta-wrap" key="cta">
                  <motion.button
                    className="accuse-cta"
                    initial={{ y: 30, opacity: 0, scale: 0.8 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setPicked(lastSurvivor)}
                  >
                    ☝ One left. Accuse {SUSPECTS[lastSurvivor].name}?
                  </motion.button>
                </div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <aside className="board-side">
          <div className="card side-card qb-card">
            <QueryBuilder tokens={tokens} onChange={setTokens} onRun={run} distinct={distinct} busy={busy} />
          </div>

          <div className="card side-card log-card">
            <div className="side-head">
              <span className="eyebrow" style={{ color: 'var(--ink)' }}>Case notes · {name}</span>
            </div>
            {log.length === 0 ? (
              <div className="log-empty">
                <Kopi className="log-kopi" mood="normal" />
                <span>Your queries land here. Start with clue 1.</span>
              </div>
            ) : (
              <ol className="log">
                {log.map((l, i) => (
                  <motion.li key={i} initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                    <span className="qn">#{i + 1}</span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {l.replaced && <SqlLine parts={tokensToParts(l.replaced)} prefix={false} strike />}
                      <SqlLine parts={tokensToParts(l.tokens)} prefix={false} />
                    </div>
                    <span className={`rows ${outcome.rowsAfter[i] === 0 ? 'zero' : ''}`}>{outcome.rowsAfter[i]}</span>
                  </motion.li>
                ))}
              </ol>
            )}
          </div>

          <div className="card side-card feed-card hide-mobile">
            <LiveFeed max={5} />
          </div>
        </aside>
      </main>

      <AnimatePresence>
        {picked !== null && (
          <Dossier
            key="dossier"
            s={SUSPECTS[picked]}
            status={{ alive: outcome.survivors.has(picked), q: outcome.dropped.get(picked)?.q }}
            revealNull={fixed}
            onClose={() => setPicked(null)}
            onAccuse={() => accuse(picked)}
          />
        )}
        {reveal && <NullReveal key="reveal" thief={SUSPECTS[THIEF_ID]} query={log[reveal.q].tokens} qIndex={reveal.q} onFix={applyFix} />}
        {accusing !== null && <AccuseOverlay key="accuse" s={SUSPECTS[accusing]} correct={accusing === THIEF_ID} onDone={finish} />}
      </AnimatePresence>
    </div>
  )
}
