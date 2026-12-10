import { motion } from 'framer-motion'
import type { Clue } from '../data/case'

export function ClueCard({ clue, compact = false, onTap }: { clue: Clue; compact?: boolean; onTap?: () => void }) {
  const tappable = !!onTap
  return (
    <motion.div
      key={clue.id}
      className={`clue ${tappable ? 'tappable' : ''}`}
      initial={{ y: -40, rotate: -6, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, rotate: clue.id % 2 ? -1.2 : 1.2, opacity: 1, scale: 1 }}
      exit={{ x: 60, opacity: 0, rotate: 8 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      whileTap={tappable ? { scale: 0.97 } : undefined}
      style={compact ? { padding: '9px 12px' } : undefined}
      role={tappable ? 'button' : undefined}
      tabIndex={tappable ? 0 : undefined}
      aria-label={tappable ? `Clue ${clue.id}: ${clue.text} Tap to fill the query for this clue.` : undefined}
      onClick={onTap}
      onKeyDown={
        tappable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onTap()
              }
            }
          : undefined
      }
    >
      <div className="emoji" style={compact ? { width: 38, height: 38, fontSize: 22 } : undefined}>{clue.emoji}</div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="who">
          Clue {clue.id} · {clue.witness}
        </div>
        <div className="text" style={compact ? { fontSize: 14 } : undefined}>“{clue.text}”</div>
      </div>
      {tappable && <span className="clue-fill" aria-hidden>tap to<br />fill ✎</span>}
    </motion.div>
  )
}
