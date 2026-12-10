import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  COLUMN_VALUES,
  COLUMNS,
  expecting,
  fmtVal,
  isComplete,
  tokensToParts,
  type Col,
  type Op,
  type Token,
} from '../sql/engine'
import { sfx } from '../lib/sfx'
import { SqlLine } from './SqlLine'

const PROMPT = {
  term: 'Tap a column',
  op: 'Tap an operator',
  val: 'Tap a value',
  joiner: 'Run it — or chain AND / OR',
} as const

export function QueryBuilder({
  tokens,
  onChange,
  onRun,
  distinct,
  busy,
  suggest,
  guide,
}: {
  tokens: Token[]
  onChange: (t: Token[]) => void
  onRun: () => void
  distinct: boolean
  busy?: boolean
  /** first-run coaching: the next chip to tap (pulses), and what to say about it */
  suggest?: Token | null
  guide?: string | null
}) {
  const exp = expecting(tokens)
  const last = tokens[tokens.length - 1]
  const lastCol = [...tokens].reverse().find((t) => t.k === 'col') as { k: 'col'; v: Col } | undefined
  const add = (t: Token) => {
    sfx.tap()
    onChange([...tokens, t])
  }

  let chips: { key: string; label: string; cls: string; tok: Token; aria?: string }[] = []
  if (exp === 'term') {
    if (last?.k !== 'not') chips.push({ key: 'not', label: 'NOT', cls: 'conj', tok: { k: 'not' } })
    chips = chips.concat(COLUMNS.map((c) => ({ key: c, label: c, cls: 'col', tok: { k: 'col', v: c } as Token, aria: `column ${c}` })))
  } else if (exp === 'op') {
    const ops: Op[] = ['=', '<>', 'IS NULL', 'IS NOT NULL']
    if (distinct) ops.push('IS DISTINCT FROM')
    chips = ops.map((o) => ({ key: o, label: o, cls: o === 'IS DISTINCT FROM' ? 'new' : 'op', tok: { k: 'op', v: o } as Token, aria: `operator ${o === '=' ? 'equals' : o === '<>' ? 'not equal' : o}` }))
  } else if (exp === 'val' && lastCol) {
    chips = COLUMN_VALUES[lastCol.v].map((v) => ({
      key: String(v),
      label: fmtVal(v),
      cls: v === null ? 'val nullv' : 'val',
      tok: { k: 'val', v } as Token,
      aria: `value ${v === null ? 'NULL' : String(v)}`,
    }))
  } else if (exp === 'joiner') {
    chips = [
      { key: 'and', label: 'AND', cls: 'conj', tok: { k: 'conj', v: 'AND' } },
      { key: 'or', label: 'OR', cls: 'conj', tok: { k: 'conj', v: 'OR' } },
    ]
  }

  const ready = isComplete(tokens) && !busy
  const tray = useRef<HTMLDivElement>(null)
  // keep the coached chip on screen when the tray scrolls sideways on phones
  const suggestKey = suggest ? JSON.stringify(suggest) : ''
  useEffect(() => {
    const el = tray.current
    if (!el || !suggestKey) return
    const t = setTimeout(() => {
      const chip = el.querySelector<HTMLElement>('.chip.suggest')
      if (!chip) return
      const over = chip.offsetLeft + chip.offsetWidth - (el.scrollLeft + el.clientWidth)
      const under = chip.offsetLeft - el.scrollLeft
      if (over > 0) el.scrollTo({ left: el.scrollLeft + over + 16, behavior: 'smooth' })
      else if (under < 0) el.scrollTo({ left: chip.offsetLeft - 16, behavior: 'smooth' })
    }, 250)
    return () => clearTimeout(t)
  }, [suggestKey, exp])
  const sameTok = (a: Token, b?: Token | null) => !!b && JSON.stringify(a) === JSON.stringify(b)

  // Show fades + a nudge arrow when the tray has chips hiding off either edge (phones scroll it sideways).
  const [edges, setEdges] = useState({ left: false, right: false })
  const measure = useCallback(() => {
    const el = tray.current
    if (!el) return
    const left = el.scrollLeft > 4
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }))
  }, [])
  useEffect(() => {
    const el = tray.current
    if (!el) return
    if (!suggestKey) el.scrollTo({ left: 0 })
    const t = setTimeout(measure, 350) // after the chips spring in
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      clearTimeout(t)
      ro.disconnect()
    }
  }, [exp, chips.length, measure, suggestKey])
  const nudgeRight = () => tray.current?.scrollBy({ left: tray.current.clientWidth * 0.7, behavior: 'smooth' })
  const step = exp === 'term' ? 1 : exp === 'op' ? 2 : exp === 'val' ? 3 : 4

  return (
    <div className="qb">
      <div className="qb-console dark">
        <div className="qb-console-top">
          <span className="eyebrow" style={{ color: '#8c84a8' }}>your query</span>
          <span className="role-badge">role: detective · read-only</span>
        </div>
        <SqlLine parts={tokensToParts(tokens)} caret placeholder="…tap the chips below" />
      </div>

      <div className="qb-prompt">
        <span className="qb-prompt-text">
          <span className="qb-steps" aria-hidden>
            {[1, 2, 3].map((n) => (
              <i key={n} className={n < step ? 'done' : n === step ? 'now' : ''} />
            ))}
          </span>
          <span className={guide ? 'qb-guide' : undefined} aria-live="polite">{guide ?? PROMPT[exp]}</span>
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="chip" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => onChange(tokens.slice(0, -1))} disabled={!tokens.length} aria-label="Delete last chip">
            ⌫
          </button>
          <button className="chip" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => onChange([])} disabled={!tokens.length}>
            clear
          </button>
        </div>
      </div>

      <div className={`qb-tray-wrap ${edges.left ? 'more-left' : ''} ${edges.right ? 'more-right' : ''}`}>
        <div className="qb-tray" ref={tray} onScroll={measure} role="group" aria-label={PROMPT[exp]}>
          <AnimatePresence mode="popLayout" initial={false}>
            {chips.map((c, i) => (
              <motion.button
                key={`${exp}-${c.key}`}
                className={`chip ${c.cls} ${sameTok(c.tok, suggest) ? 'suggest' : ''}`}
                initial={{ scale: 0.4, opacity: 0, y: 8 }}
                animate={{ scale: 1, opacity: 1, y: 0, transition: { delay: i * 0.03, type: 'spring', stiffness: 500, damping: 22 } }}
                exit={{ scale: 0.4, opacity: 0, transition: { duration: 0.1 } }}
                onClick={() => add(c.tok)}
                aria-label={c.aria}
              >
                {c.label}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        {edges.right && (
          <button className="qb-more" onClick={nudgeRight} aria-label="Show more chips">
            ›
          </button>
        )}
      </div>

      <button className={`btn block ${ready ? '' : 'ghost'} ${ready && guide ? 'pulse' : ''}`} onClick={onRun} disabled={!ready}>
        {busy ? 'Running…' : 'RUN QUERY ▶'}
      </button>
    </div>
  )
}
