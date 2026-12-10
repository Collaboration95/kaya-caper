import { AnimatePresence, motion } from 'framer-motion'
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
}: {
  tokens: Token[]
  onChange: (t: Token[]) => void
  onRun: () => void
  distinct: boolean
  busy?: boolean
}) {
  const exp = expecting(tokens)
  const last = tokens[tokens.length - 1]
  const lastCol = [...tokens].reverse().find((t) => t.k === 'col') as { k: 'col'; v: Col } | undefined
  const add = (t: Token) => onChange([...tokens, t])

  let chips: { key: string; label: string; cls: string; tok: Token }[] = []
  if (exp === 'term') {
    if (last?.k !== 'not') chips.push({ key: 'not', label: 'NOT', cls: 'conj', tok: { k: 'not' } })
    chips = chips.concat(COLUMNS.map((c) => ({ key: c, label: c, cls: 'col', tok: { k: 'col', v: c } as Token })))
  } else if (exp === 'op') {
    const ops: Op[] = ['=', '<>', 'IS NULL', 'IS NOT NULL']
    if (distinct) ops.push('IS DISTINCT FROM')
    chips = ops.map((o) => ({ key: o, label: o, cls: o === 'IS DISTINCT FROM' ? 'new' : 'op', tok: { k: 'op', v: o } as Token }))
  } else if (exp === 'val' && lastCol) {
    chips = COLUMN_VALUES[lastCol.v].map((v) => ({
      key: String(v),
      label: fmtVal(v),
      cls: v === null ? 'val nullv' : 'val',
      tok: { k: 'val', v } as Token,
    }))
  } else if (exp === 'joiner') {
    chips = [
      { key: 'and', label: 'AND', cls: 'conj', tok: { k: 'conj', v: 'AND' } },
      { key: 'or', label: 'OR', cls: 'conj', tok: { k: 'conj', v: 'OR' } },
    ]
  }

  const ready = isComplete(tokens) && !busy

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
        <span>{PROMPT[exp]}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="chip" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => onChange(tokens.slice(0, -1))} disabled={!tokens.length} aria-label="Delete last chip">
            ⌫
          </button>
          <button className="chip" style={{ padding: '4px 10px', fontSize: 13 }} onClick={() => onChange([])} disabled={!tokens.length}>
            clear
          </button>
        </div>
      </div>

      <div className="qb-tray">
        <AnimatePresence mode="popLayout" initial={false}>
          {chips.map((c, i) => (
            <motion.button
              key={`${exp}-${c.key}`}
              className={`chip ${c.cls}`}
              initial={{ scale: 0.4, opacity: 0, y: 8 }}
              animate={{ scale: 1, opacity: 1, y: 0, transition: { delay: i * 0.03, type: 'spring', stiffness: 500, damping: 22 } }}
              exit={{ scale: 0.4, opacity: 0, transition: { duration: 0.1 } }}
              onClick={() => add(c.tok)}
            >
              {c.label}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      <button className={`btn block ${ready ? '' : 'ghost'}`} onClick={onRun} disabled={!ready}>
        {busy ? 'Running…' : 'RUN QUERY ▶'}
      </button>
    </div>
  )
}
