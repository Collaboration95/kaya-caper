import { AnimatePresence, motion } from 'framer-motion'
import { memo, useEffect, useRef, useState } from 'react'
import { SuspectArt } from '../art/SuspectArt'
import { Handcuffs, PoofCloud } from '../art/Props'
import type { Suspect } from '../data/suspects'

interface CellProps {
  s: Suspect
  alive: boolean
  glow?: 'null' | 'cuffed' | 'pick'
  /** this face would poof if the query being built ran now */
  doomed?: boolean
  onPick?: (id: number) => void
}

const Cell = memo(function Cell({ s, alive, glow, doomed, onPick }: CellProps) {
  const prev = useRef(alive)
  const [poofKey, setPoofKey] = useState(0)
  const [revived, setRevived] = useState(0)
  useEffect(() => {
    if (prev.current && !alive) setPoofKey((k) => k + 1)
    if (!prev.current && alive) setRevived((k) => k + 1)
    prev.current = alive
  }, [alive])

  // scatter the poofs so a big WHERE ripples across the grid instead of blinking
  const delay = ((s.id * 7) % 13) * 0.028
  const cls = ['cell', !alive && glow !== 'null' && glow !== 'cuffed' ? 'dead' : '', glow === 'null' ? 'null-glow' : '', glow === 'cuffed' ? 'cuffed' : '', glow === 'pick' ? 'pick' : '', alive && doomed ? 'doomed' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <button
      className={cls}
      onClick={onPick ? () => onPick(s.id) : undefined}
      tabIndex={onPick ? 0 : -1}
      aria-label={`${s.name}${alive ? (doomed ? ', would be cleared by this query' : '') : ', cleared'}`}
    >
      <motion.div
        key={revived}
        className="art"
        initial={revived ? { scale: 0.2, rotate: -20 } : false}
        animate={{ scale: alive || glow === 'null' || glow === 'cuffed' ? 1 : 0.84, rotate: 0, y: 0 }}
        transition={
          alive
            ? { type: 'spring', stiffness: 420, damping: 14 }
            : { duration: 0.35, delay: delay + 0.12 }
        }
        whileHover={onPick && alive ? { y: -3, scale: 1.06 } : undefined}
      >
        <SuspectArt s={s} />
      </motion.div>
      <AnimatePresence>
        {poofKey > 0 && (
          <motion.div
            key={poofKey}
            className="poof"
            initial={{ scale: 0.2, opacity: 1, rotate: 0 }}
            animate={{ scale: [0.2, 1.05, 1.25], opacity: [1, 1, 0], rotate: 40 }}
            transition={{ duration: 0.7, delay, ease: 'easeOut' }}
            onAnimationComplete={() => setPoofKey(0)}
          >
            <PoofCloud />
          </motion.div>
        )}
      </AnimatePresence>
      {glow === 'cuffed' && (
        <motion.div
          className="cuffs"
          initial={{ y: -260, scale: 3.2, rotate: -40, opacity: 0 }}
          animate={{ y: 0, scale: 1, rotate: -10, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 520, damping: 17, mass: 1.2 }}
        >
          <Handcuffs />
        </motion.div>
      )}
    </button>
  )
})

export function SuspectGrid({
  suspects,
  survivors,
  glow,
  preview,
  onPick,
  className = '',
}: {
  suspects: Suspect[]
  survivors: Set<number>
  glow?: Map<number, 'null' | 'cuffed' | 'pick'>
  /** ids the query being built would remove */
  preview?: Set<number> | null
  onPick?: (id: number) => void
  className?: string
}) {
  return (
    <div className={`grid ${className}`}>
      {suspects.map((s) => (
        <Cell key={s.id} s={s} alive={survivors.has(s.id)} glow={glow?.get(s.id)} doomed={preview?.has(s.id)} onPick={onPick} />
      ))}
    </div>
  )
}
