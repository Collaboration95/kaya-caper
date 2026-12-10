import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import { accuse as apiAccuse, nullHint, runQueries, savePlayer, usePresenceCount } from '../lib/api'
import { useNow, useShake } from '../lib/hooks'
import { setMuted, sfx, useMuted } from '../lib/sfx'
import { evaluate, isComplete, nullSafe, parse, runAll, tokensToParts, type Expr, type Token } from '../sql/engine'

export interface GameResult {
  win: boolean
  accusedId: number
  culpritId: number
  queries: number
  ms: number
  nullBitten: boolean
  fixed: boolean
}

interface LogEntry {
  tokens: Token[]
  replaced?: Token[]
}

interface RunState {
  survivors: Set<number>
  rowsAfter: number[]
}

const ALL = new Set(SUSPECTS.map((s) => s.id))
const toExprs = (entries: LogEntry[]) => entries.map((e) => parse(e.tokens) as Expr)

export function Board({ name, onFinish }: { name: string; onFinish: (r: GameResult) => void }) {
  const [start] = useState(() => Date.now())
  const [log, setLog] = useState<LogEntry[]>([])
  const [tokens, setTokens] = useState<Token[]>([])
  const [queries, setQueries] = useState(0)
  const [distinct, setDistinct] = useState(false)
  const [reveal, setReveal] = useState<{ q: number } | null>(null)
  const [fixed, setFixed] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const [verdict, setVerdict] = useState<{ id: number; correct: boolean; culprit: number } | null>(null)
  const [accusingId, setAccusingId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [state, setState] = useState<RunState>({ survivors: ALL, rowsAfter: [] })
  const [culprit, setCulprit] = useState<number | null>(null)
  const [zeroNoNull, setZeroNoNull] = useState(false)
  const [offline, setOffline] = useState(false)
  const offlineRef = useRef(false)
  const [shakeCls, shake] = useShake()
  const endMs = useRef(0)
  const live = usePresenceCount('board')
  const muted = useMuted()
  // make sure the room feed shows a name even if the player deep-linked past the join screen
  useEffect(() => {
    savePlayer(name).catch(() => {})
  }, [name])

  const elapsed = useNow(!done, start)
  const clueCount = Math.min(CLUES.length, 1 + Math.floor(elapsed / CLUE_INTERVAL_MS))
  const nextIn = clueCount < CLUES.length ? CLUE_INTERVAL_MS - (elapsed % CLUE_INTERVAL_MS) : 0

  // Local three-valued engine: only used to label "eliminated by query #n" and as an offline fallback.
  const local = useMemo(() => runAll(SUSPECTS, log.map((l) => l.tokens)), [log])
  const outcome = state
  const left = outcome.survivors.size

  // Preview before RUN: the local engine says which faces the chips so far would clear. The real run stays in Postgres.
  const preview = useMemo(() => {
    if (busy || !isComplete(tokens)) return null
    const e = parse(tokens)
    if (!e) return null
    const gone = new Set<number>()
    for (const s of SUSPECTS) if (state.survivors.has(s.id) && evaluate(e, s) !== true) gone.add(s.id)
    return gone
  }, [tokens, state.survivors, busy])

  const goOffline = () => {
    offlineRef.current = true
    setOffline(true)
  }

  /** Runs the whole chain in Postgres (read-only role). Falls back to the local engine if the network fails. */
  const exec = async (entries: LogEntry[], logIt: boolean): Promise<RunState> => {
    setBusy(true)
    let res: RunState
    try {
      if (offlineRef.current) throw new Error('offline')
      const r = await runQueries(toExprs(entries), logIt)
      res = { survivors: new Set(r.survivors), rowsAfter: r.rows_after }
    } catch {
      goOffline()
      const o = runAll(SUSPECTS, entries.map((e) => e.tokens))
      res = { survivors: o.survivors, rowsAfter: o.rowsAfter }
    }
    setState(res)
    setBusy(false)
    return res
  }

  const hintFor = async (entries: LogEntry[]) => {
    if (!offlineRef.current) {
      try {
        return await nullHint(toExprs(entries))
      } catch {
        goOffline()
      }
    }
    const d = runAll(SUSPECTS, entries.map((e) => e.tokens)).dropped.get(THIEF_ID)
    return d?.byNull ? { culprit: THIEF_ID, q: d.q } : null
  }

  const run = async () => {
    if (busy || !isComplete(tokens)) return
    const next = [...log, { tokens }]
    setLog(next)
    setTokens([])
    setQueries((q) => q + 1)
    setZeroNoNull(false)
    const before = state.survivors.size
    const res = await exec(next, true)
    sfx.poof(before - res.survivors.size)
    if (res.survivors.size === 0) {
      sfx.zero()
      shake()
      const hint = await hintFor(next)
      if (hint) {
        setCulprit(hint.culprit)
        setTimeout(() => {
          sfx.mystery()
          setReveal({ q: hint.q })
        }, 700)
      } else setZeroNoNull(true)
    }
  }

  const applyFix = () => {
    if (!reveal) return
    const q = reveal.q
    const next = log.map((e, i) => (i === q ? { tokens: nullSafe(e.tokens), replaced: e.tokens } : e))
    setLog(next)
    setQueries((n) => n + 1)
    setDistinct(true)
    setFixed(true)
    setReveal(null)
    exec(next, false)
  }

  const undo = () => {
    const next = log.slice(0, -1)
    setLog(next)
    setZeroNoNull(false)
    exec(next, false)
  }

  const accuse = async (id: number) => {
    setPicked(null)
    endMs.current = Date.now() - start
    setDone(true)
    setAccusingId(id)
    let v: { id: number; correct: boolean; culprit: number }
    try {
      if (offlineRef.current) throw new Error('offline')
      const r = await apiAccuse(id, queries, endMs.current, fixed)
      v = { id, correct: r.correct, culprit: r.culprit }
    } catch {
      v = { id, correct: id === THIEF_ID, culprit: THIEF_ID }
    }
    setVerdict(v)
  }

  const finish = useCallback(() => {
    if (!verdict) return
    const bitten = fixed || !!runAll(SUSPECTS, log.map((l) => l.tokens)).dropped.get(verdict.culprit)?.byNull
    onFinish({
      win: verdict.correct,
      accusedId: verdict.id,
      culpritId: verdict.culprit,
      queries,
      ms: endMs.current,
      nullBitten: bitten,
      fixed,
    })
  }, [verdict, onFinish, queries, fixed, log])

  const glow = useMemo(() => {
    const m = new Map<number, 'null' | 'cuffed' | 'pick'>()
    if (reveal && culprit !== null) m.set(culprit, 'null')
    if (picked !== null) m.set(picked, 'pick')
    return m
  }, [reveal, picked, culprit])

  const zeroNotNull = zeroNoNull && left === 0
  const accusing = accusingId
  const lastSurvivor = left === 1 ? [...outcome.survivors][0] : null
  const [viewIdx, setViewIdx] = useState<number | null>(null)
  useEffect(() => setViewIdx(null), [clueCount])
  const clue = CLUES[viewIdx ?? clueCount - 1]

  // First-run coaching: walk a new detective through clue 1 one chip at a time, until their first RUN.
  const coach = useMemo(() => {
    if (log.length > 0) return { suggest: null, guide: null }
    if (isComplete(tokens)) return { suggest: null, guide: 'Nice! Now hit RUN ▶' }
    const target = CLUES[0].hint
    const onTrack = tokens.length < target.length && tokens.every((t, i) => JSON.stringify(t) === JSON.stringify(target[i]))
    if (!onTrack) return { suggest: null, guide: null }
    const next = target[tokens.length]
    const label = next.k === 'col' ? next.v : next.k === 'op' ? next.v : next.k === 'val' ? String(next.v) : ''
    const guide = tokens.length === 0 ? `Clue 1: tap ${label} 👇` : `Now tap ${label} 👇`
    return { suggest: next, guide }
  }, [log.length, tokens])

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
          <button
            className="mute-btn"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Turn sound and vibration on' : 'Mute sound and vibration'}
            aria-pressed={muted}
            title={muted ? 'Sound off' : 'Sound on'}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <span className="pill hide-sm" title={offline ? 'Offline: queries run in your browser' : 'Queries run in Postgres'}><span className="live-dot" style={offline ? { background: 'var(--ink-3)' } : undefined} />{offline ? 'offline' : `${live} live`}</span>
        </div>
      </header>

      <main className="board">
        <section className="board-main">
          <div className="clue-zone">
            <AnimatePresence mode="wait">
              <ClueCard key={clue.id} clue={clue} onTap={() => {
                  if (busy) return
                  sfx.tap()
                  setTokens(clue.hint)
                }} />
            </AnimatePresence>
            <div className="clue-meta">
              <div className="clue-dots">
                {CLUES.map((c, i) =>
                  i < clueCount ? (
                    <button
                      key={c.id}
                      className={`clue-dot on ${c.id === clue.id ? 'current' : ''}`}
                      title={c.text}
                      aria-label={`Show clue ${c.id}`}
                      aria-pressed={c.id === clue.id}
                      onClick={() => setViewIdx(i)}
                    >
                      {c.emoji}
                    </button>
                  ) : (
                    <span key={c.id} className="clue-dot" aria-label={`Clue ${c.id} not heard yet`}>?</span>
                  ),
                )}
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
            <AnimatePresence>
              {preview && (
                <motion.span
                  key="preview"
                  className={`preview-pill ${left - preview.size === 0 ? 'zero' : ''}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  aria-live="polite"
                >
                  RUN → <b className="mono">{left - preview.size}</b> left
                </motion.span>
              )}
            </AnimatePresence>
            <span style={{ flex: 1 }} />
            {log.length > 0 && (
              <button className="chip" style={{ fontSize: 12, padding: '5px 10px' }} onClick={undo}>↶ undo #{log.length}</button>
            )}
          </div>

          <div className={`grid-wrap ${shakeCls}`}>
            <SuspectGrid suspects={SUSPECTS} survivors={outcome.survivors} glow={glow} preview={preview} onPick={setPicked} />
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
            <QueryBuilder tokens={tokens} onChange={setTokens} onRun={run} distinct={distinct} busy={busy} suggest={coach.suggest} guide={coach.guide} />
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
                    <span className={`rows ${outcome.rowsAfter[i] === 0 ? 'zero' : ''}`}>{busy && i >= outcome.rowsAfter.length ? '…' : outcome.rowsAfter[i]}</span>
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
            status={{ alive: outcome.survivors.has(picked), q: local.dropped.get(picked)?.q }}
            revealNull={fixed}
            onClose={() => setPicked(null)}
            onAccuse={() => accuse(picked)}
          />
        )}
        {reveal && culprit !== null && <NullReveal key="reveal" thief={SUSPECTS[culprit]} query={log[reveal.q].tokens} qIndex={reveal.q} onFix={applyFix} />}
        {verdict && <AccuseOverlay key="accuse" s={SUSPECTS[verdict.id]} correct={verdict.correct} onDone={finish} />}
      </AnimatePresence>
    </div>
  )
}
