import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Kopi } from '../art/Kopi'
import { SuspectArt } from '../art/SuspectArt'
import { SUSPECTS, type Suspect } from '../data/suspects'
import { evaluate, exprToSql, nullCulprit, nullSafe, parse, tokensToParts, type Token, type Tri } from '../sql/engine'
import { SqlLine } from './SqlLine'

const triLabel = (t: Tri) => (t === null ? 'NULL' : t ? 'TRUE' : 'FALSE')

export function NullReveal({
  thief,
  query,
  qIndex,
  onFix,
}: {
  thief: Suspect
  query: Token[]
  qIndex: number
  onFix: () => void
}) {
  const [beat, setBeat] = useState(0)
  const fixRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (beat >= 3) setTimeout(() => fixRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 350)
  }, [beat])
  useEffect(() => {
    const ts = [1500, 3300, 5200].map((ms, i) => setTimeout(() => setBeat(i + 1), ms))
    return () => ts.forEach(clearTimeout)
  }, [])

  const full = parse(query)!
  const expr = nullCulprit(full, thief) ?? full
  const sampleTrue = SUSPECTS.find((s) => s.stall && s.stall !== 'drinks' && s.id !== thief.id)!
  const sampleFalse = SUSPECTS.find((s) => s.stall === 'drinks')!
  const table: { s: Suspect; v: string; r: Tri }[] = [
    { s: sampleTrue, v: `'${sampleTrue.stall}'`, r: evaluate(expr, sampleTrue) },
    { s: sampleFalse, v: `'${sampleFalse.stall}'`, r: evaluate(expr, sampleFalse) },
    { s: thief, v: 'NULL', r: evaluate(expr, thief) },
  ]
  const fixed = nullSafe(query)

  return (
    <motion.div className="reveal dark" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="reveal-inner">
        <AnimatePresence mode="wait">
          {beat === 0 ? (
            <motion.div key="zero" className="reveal-zero" initial={{ scale: 3, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: -8, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>
              <div className="stamp" style={{ fontSize: 'clamp(54px, 14vw, 110px)' }}>0 rows</div>
              <p>Everyone’s innocent?! …but the toast is still gone.</p>
            </motion.div>
          ) : (
            <motion.div key="story" className="reveal-story" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="reveal-head">
                <motion.div className="spot" initial={{ scale: 0.3, y: 60, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
                  <div className="spot-light" />
                  <SuspectArt s={thief} bg={false} className="spot-art" />
                </motion.div>
                <div>
                  <div className="eyebrow" style={{ color: '#b9afff' }}>Plot twist · query #{qIndex + 1}</div>
                  <h2 className="display reveal-title">
                    {thief.name} slipped through your <span className="mono">{query.some((t) => t.k === 'op' && t.v === '<>') ? '<>' : 'NOT'}</span>
                  </h2>
                  <SqlLine parts={tokensToParts(query)} className="reveal-q" />
                  <p className="reveal-p">
                    Their stall sign was blank: <b className="mono nullword">stall IS NULL</b>. In SQL, NULL means <i>unknown</i>. Is unknown ≠ 'drinks'? <b>Unknown.</b>
                  </p>
                </div>
              </div>

              {beat >= 2 && (
                <motion.div className="tri" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  <div className="tri-row tri-h mono">
                    <span>stall</span>
                    <span>{exprToSql(expr)}</span>
                    <span>WHERE keeps?</span>
                  </div>
                  {table.map((t, i) => (
                    <motion.div key={t.s.id} className={`tri-row mono ${t.r === null ? 'is-null' : ''}`} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.25 }}>
                      <span className="tri-who">
                        <SuspectArt s={t.s} bg={false} className="tri-face" />
                        {t.v}
                      </span>
                      <span className={`tri-val v-${triLabel(t.r)}`}>{triLabel(t.r)}</span>
                      <span>{t.r === true ? '✅ kept' : t.r === null ? '❌ dropped — silently' : '❌ dropped'}</span>
                    </motion.div>
                  ))}
                  <p className="tri-note">
                    Three-valued logic: TRUE, FALSE and NULL. <b>WHERE only keeps TRUE</b>, so NULL rows vanish without a word.
                  </p>
                </motion.div>
              )}

              {beat >= 3 && (
                <motion.div ref={fixRef} className="fix" initial={{ y: 30, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
                  <Kopi className="fix-kopi" mood="smug" glass={false} />
                  <div className="fix-body">
                    <div className="eyebrow" style={{ color: 'var(--yolk)' }}>New chip unlocked</div>
                    <SqlLine parts={tokensToParts(fixed)} prefix={false} className="fix-q" />
                    <p>NULL-safe: treats “unknown” as just another value.</p>
                    <button className="btn null" onClick={onFix}>↺ Rewrite query #{qIndex + 1}</button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
