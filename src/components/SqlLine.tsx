import type { SqlPart } from '../sql/engine'

/** Renders "select * from suspects where …" with syntax colours; `reveal` types it out char by char. */
export function SqlLine({
  parts,
  reveal,
  caret = false,
  prefix = true,
  placeholder,
  strike,
  className = '',
}: {
  parts: SqlPart[]
  reveal?: number
  caret?: boolean
  prefix?: boolean
  placeholder?: string
  strike?: boolean
  className?: string
}) {
  let budget = reveal ?? Infinity
  const shown: SqlPart[] = []
  parts.forEach((p, i) => {
    const sep = i === 0 ? '' : ' '
    const full = sep + p.text
    if (budget <= 0) return
    shown.push({ ...p, text: full.slice(0, budget) })
    budget -= full.length
  })
  return (
    <div className={`sql ${className}`}>
      {prefix && (
        <span className="dim">
          <span className="kw" style={{ opacity: 0.75 }}>select</span> * <span className="kw" style={{ opacity: 0.75 }}>from</span> suspects{' '}
          <span className="kw">where</span>{' '}
        </span>
      )}
      <span style={strike ? { textDecoration: 'line-through', textDecorationThickness: 2, opacity: 0.55 } : undefined}>
        {shown.map((p, i) => (
          <span key={i} className={p.kind}>
            {p.text}
          </span>
        ))}
      </span>
      {parts.length === 0 && placeholder && <span className="dim" style={{ fontStyle: 'italic' }}>{placeholder}</span>}
      {caret && <span className="caret" />}
    </div>
  )
}

export const partsLength = (parts: SqlPart[]) => parts.reduce((n, p, i) => n + p.text.length + (i === 0 ? 0 : 1), 0)
