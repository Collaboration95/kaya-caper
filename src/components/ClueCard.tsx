import { motion } from 'framer-motion'
import type { Clue } from '../data/case'

export function ClueCard({ clue, compact = false }: { clue: Clue; compact?: boolean }) {
  return (
    <motion.div
      key={clue.id}
      className="clue"
      initial={{ y: -40, rotate: -6, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, rotate: clue.id % 2 ? -1.2 : 1.2, opacity: 1, scale: 1 }}
      exit={{ x: 60, opacity: 0, rotate: 8 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      style={compact ? { padding: '9px 12px' } : undefined}
    >
      <div className="emoji" style={compact ? { width: 38, height: 38, fontSize: 22 } : undefined}>{clue.emoji}</div>
      <div style={{ minWidth: 0 }}>
        <div className="who">
          Clue {clue.id} · {clue.witness}
        </div>
        <div className="text" style={compact ? { fontSize: 14 } : undefined}>“{clue.text}”</div>
      </div>
    </motion.div>
  )
}
