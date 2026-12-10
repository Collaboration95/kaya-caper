// A tiny WHERE-clause engine with real SQL three-valued logic.
// Chips compile to tokens → AST → TRUE / FALSE / NULL per row. WHERE keeps TRUE only.

import type { Suspect } from '../data/suspects'

export type Col = 'hat' | 'slippers' | 'glasses' | 'stall' | 'shirt'
export type Op = '=' | '<>' | 'IS NULL' | 'IS NOT NULL' | 'IS DISTINCT FROM'
export type Val = string | boolean | null
export type Tri = true | false | null

export type Token =
  | { k: 'col'; v: Col }
  | { k: 'op'; v: Op }
  | { k: 'val'; v: Val }
  | { k: 'conj'; v: 'AND' | 'OR' }
  | { k: 'not' }

export type Expr =
  | { t: 'or'; items: Expr[] }
  | { t: 'and'; items: Expr[] }
  | { t: 'not'; e: Expr }
  | { t: 'cmp'; col: Col; op: Op; val: Val }

export const COLUMNS: Col[] = ['slippers', 'hat', 'stall', 'glasses', 'shirt']
export const COLUMN_VALUES: Record<Col, Val[]> = {
  slippers: [true, false],
  glasses: [true, false],
  hat: ['bucket', 'cap', 'chef', 'beanie', 'none'],
  stall: ['drinks', 'satay', 'laksa', 'chicken_rice', 'toast', null],
  shirt: ['red', 'blue', 'green', 'yellow', 'white'],
}

export const needsValue = (op: Op) => op !== 'IS NULL' && op !== 'IS NOT NULL'

export type Expect = 'term' | 'op' | 'val' | 'joiner'

export function expecting(tokens: Token[]): Expect {
  const last = tokens[tokens.length - 1]
  if (!last || last.k === 'conj' || last.k === 'not') return 'term'
  if (last.k === 'col') return 'op'
  if (last.k === 'op') return needsValue(last.v) ? 'val' : 'joiner'
  return 'joiner'
}

export const isComplete = (tokens: Token[]) => tokens.length > 0 && expecting(tokens) === 'joiner'

export function parse(tokens: Token[]): Expr | null {
  if (!isComplete(tokens)) return null
  let i = 0
  const term = (): Expr => {
    if (tokens[i]?.k === 'not') {
      i++
      return { t: 'not', e: term() }
    }
    const col = tokens[i++] as { k: 'col'; v: Col }
    const op = tokens[i++] as { k: 'op'; v: Op }
    let val: Val = null
    if (needsValue(op.v)) val = (tokens[i++] as { k: 'val'; v: Val }).v
    return { t: 'cmp', col: col.v, op: op.v, val }
  }
  // AND binds tighter than OR, like Postgres.
  const ors: Expr[] = []
  let ands: Expr[] = [term()]
  while (i < tokens.length) {
    const conj = tokens[i++] as { k: 'conj'; v: 'AND' | 'OR' }
    const next = term()
    if (conj.v === 'AND') ands.push(next)
    else {
      ors.push(ands.length === 1 ? ands[0] : { t: 'and', items: ands })
      ands = [next]
    }
  }
  ors.push(ands.length === 1 ? ands[0] : { t: 'and', items: ands })
  return ors.length === 1 ? ors[0] : { t: 'or', items: ors }
}

export function evaluate(e: Expr, row: Suspect): Tri {
  switch (e.t) {
    case 'cmp': {
      const v = row[e.col] as Val
      if (e.op === 'IS NULL') return v === null
      if (e.op === 'IS NOT NULL') return v !== null
      if (e.op === 'IS DISTINCT FROM') {
        if (v === null && e.val === null) return false
        if (v === null || e.val === null) return true
        return v !== e.val
      }
      if (v === null || e.val === null) return null // the whole point of this game
      return e.op === '=' ? v === e.val : v !== e.val
    }
    case 'not': {
      const r = evaluate(e.e, row)
      return r === null ? null : !r
    }
    case 'and': {
      let sawNull = false
      for (const it of e.items) {
        const r = evaluate(it, row)
        if (r === false) return false
        if (r === null) sawNull = true
      }
      return sawNull ? null : true
    }
    case 'or': {
      let sawNull = false
      for (const it of e.items) {
        const r = evaluate(it, row)
        if (r === true) return true
        if (r === null) sawNull = true
      }
      return sawNull ? null : false
    }
  }
}

export const fmtVal = (v: Val) => (v === null ? 'NULL' : typeof v === 'boolean' ? String(v) : `'${v}'`)

export type SqlPart = { text: string; kind: 'kw' | 'col' | 'op' | 'str' | 'lit' | 'plain' }

export function tokensToParts(tokens: Token[]): SqlPart[] {
  const out: SqlPart[] = []
  for (const t of tokens) {
    if (t.k === 'col') out.push({ text: t.v, kind: 'col' })
    else if (t.k === 'op') out.push({ text: t.v, kind: t.v.startsWith('IS') ? 'kw' : 'op' })
    else if (t.k === 'val') out.push({ text: fmtVal(t.v), kind: typeof t.v === 'string' ? 'str' : 'lit' })
    else if (t.k === 'conj') out.push({ text: t.v, kind: 'kw' })
    else out.push({ text: 'NOT', kind: 'kw' })
  }
  return out
}

export const tokensToSql = (tokens: Token[]) => tokensToParts(tokens).map((p) => p.text).join(' ')

export interface QueryRun {
  id: number
  tokens: Token[]
  rows: number
  fixed?: boolean
  replaced?: Token[]
}

export interface Outcome {
  survivors: Set<number>
  /** for each eliminated row: which query (index) dropped it and whether it was by NULL */
  dropped: Map<number, { q: number; byNull: boolean }>
  rowsAfter: number[]
}

/** Survivors = rows where every query so far is TRUE (the queries chain with AND). */
export function runAll(rows: Suspect[], history: Token[][]): Outcome {
  const exprs = history.map(parse)
  const survivors = new Set<number>()
  const dropped = new Map<number, { q: number; byNull: boolean }>()
  const rowsAfter = history.map(() => 0)
  for (const r of rows) {
    let alive = true
    exprs.forEach((e, qi) => {
      if (!alive || !e) return
      const res = evaluate(e, r)
      if (res !== true) {
        alive = false
        dropped.set(r.id, { q: qi, byNull: res === null })
      } else rowsAfter[qi]++
    })
    if (alive) survivors.add(r.id)
  }
  return { survivors, dropped, rowsAfter }
}

/** The fix the NULL reveal offers: swap <> for IS DISTINCT FROM (or add OR col IS NULL). */
export function nullSafe(tokens: Token[]): Token[] {
  // NOT col = v  →  col IS DISTINCT FROM v
  const out: Token[] = []
  let changed = false
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    const op = tokens[i + 2]
    if (t.k === 'not' && tokens[i + 1]?.k === 'col' && op?.k === 'op' && op.v === '=') {
      out.push(tokens[i + 1], { k: 'op', v: 'IS DISTINCT FROM' })
      i += 2
      changed = true
    } else if (t.k === 'op' && t.v === '<>') {
      out.push({ k: 'op', v: 'IS DISTINCT FROM' })
      changed = true
    } else out.push(t)
  }
  if (changed) return out
  const col = (tokens.find((t) => t.k === 'col') as { k: 'col'; v: Col } | undefined)?.v ?? 'stall'
  return [...tokens, { k: 'conj', v: 'OR' }, { k: 'col', v: col }, { k: 'op', v: 'IS NULL' }]
}

/** Helper for scripted demos: "slippers = true" style shorthand → tokens. */
export function cmp(col: Col, op: Op, val?: Val): Token[] {
  const t: Token[] = [{ k: 'col', v: col }, { k: 'op', v: op }]
  if (needsValue(op)) t.push({ k: 'val', v: val ?? null })
  return t
}

/** The smallest piece of a WHERE (a comparison, or NOT of one) that came out NULL for this row. */
export function nullCulprit(e: Expr, row: Suspect): Expr | null {
  if (e.t === 'cmp' || e.t === 'not') return evaluate(e, row) === null ? e : null
  for (const it of e.items) {
    const c = nullCulprit(it, row)
    if (c) return c
  }
  return null
}

export function exprToSql(e: Expr): string {
  switch (e.t) {
    case 'cmp':
      return `${e.col} ${e.op}${e.op === 'IS NULL' || e.op === 'IS NOT NULL' ? '' : ' ' + fmtVal(e.val)}`
    case 'not':
      return `NOT ${exprToSql(e.e)}`
    case 'and':
      return e.items.map(exprToSql).join(' AND ')
    case 'or':
      return e.items.map(exprToSql).join(' OR ')
  }
}
