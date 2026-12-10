import { motion } from 'framer-motion'
import { SuspectArt } from '../art/SuspectArt'
import { STALL_META, type Suspect } from '../data/suspects'

export function Dossier({
  s,
  status,
  revealNull,
  onClose,
  onAccuse,
}: {
  s: Suspect
  status: { alive: boolean; q?: number }
  revealNull: boolean
  onClose: () => void
  onAccuse: () => void
}) {
  const rows: [string, string, 'str' | 'lit' | 'null'][] = [
    ['hat', `'${s.hat}'`, 'str'],
    ['slippers', String(s.slippers), 'lit'],
    ['glasses', String(s.glasses), 'lit'],
    ['shirt', `'${s.shirt}'`, 'str'],
    ['stall', s.stall ? `'${s.stall}'` : 'NULL', s.stall ? 'str' : 'null'],
  ]
  return (
    <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="dossier card"
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 80, rotate: -4, scale: 0.9 }}
        animate={{ y: 0, rotate: 0, scale: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      >
        <button className="x" onClick={onClose} aria-label="Close">✕</button>
        <div className="dossier-art" style={{ opacity: status.alive ? 1 : 0.55, filter: status.alive ? 'none' : 'grayscale(0.8)' }}>
          <SuspectArt s={s} />
        </div>
        <div className="dossier-info">
          <div className="eyebrow">Suspect #{String(s.id + 1).padStart(2, '0')}</div>
          <h2 className="display" style={{ fontSize: 34, margin: '2px 0 4px' }}>{s.name}</h2>
          <div className="eyebrow" style={{ color: s.stall ? STALL_META[s.stall].sign : 'var(--ink-3)' }}>
            {s.stall ? `${STALL_META[s.stall].label} stall` : 'stall: — (blank sign)'}
          </div>
          <table className="row-table mono">
            <tbody>
              {rows.map(([k, v, kind]) => (
                <tr key={k} className={kind === 'null' && revealNull ? 'null-row' : ''}>
                  <td>{k}</td>
                  <td className={kind === 'null' ? 'lit' : kind}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {status.alive ? (
            <button className="btn chilli block" onClick={onAccuse}>🔒 Accuse {s.name.split(' ').slice(-1)[0]}</button>
          ) : (
            <div className="elim">💨 Eliminated by query #{(status.q ?? 0) + 1}</div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
