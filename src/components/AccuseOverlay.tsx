import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { SuspectArt } from '../art/SuspectArt'
import { Handcuffs } from '../art/Props'
import type { Suspect } from '../data/suspects'
import { sfx } from '../lib/sfx'

export function AccuseOverlay({ s, correct, onDone }: { s: Suspect; correct: boolean; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600)
    return () => clearTimeout(t)
  }, [onDone])
  // sound lands with the cuffs (0.45 s delay + spring) and the stamp (1.05 s)
  useEffect(() => {
    const a = setTimeout(() => (correct ? sfx.clank() : sfx.wrong()), 560)
    const b = setTimeout(() => correct && sfx.win(), 1120)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [correct])

  return (
    <motion.div className="accuse" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="accuse-flash" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 0.9, 0] }} transition={{ duration: 0.9, times: [0, 0.48, 0.55, 1] }} />
      <motion.div
        className="accuse-stage"
        animate={{ x: [0, 0, -14, 12, -8, 6, 0], y: [0, 0, 6, -4, 3, 0, 0] }}
        transition={{ duration: 0.9, times: [0, 0.5, 0.6, 0.7, 0.8, 0.9, 1] }}
      >
        <motion.div className="accuse-card" initial={{ scale: 0.4, rotate: -10 }} animate={{ scale: 1, rotate: correct ? -2 : 3 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
          <SuspectArt s={s} />
          <div className="accuse-name display">{s.name}</div>
        </motion.div>
        <motion.div
          className="accuse-cuffs"
          initial={{ y: -520, rotate: -60, scale: 2.4 }}
          animate={correct ? { y: 0, rotate: -12, scale: 1 } : { y: [-520, 0, -40, 220], rotate: [-60, -12, 30, 80], scale: [2.4, 1, 1, 0.8], opacity: [1, 1, 1, 0] }}
          transition={correct ? { delay: 0.45, type: 'spring', stiffness: 600, damping: 16, mass: 1.4 } : { delay: 0.45, duration: 1.1, times: [0, 0.3, 0.5, 1] }}
        >
          <Handcuffs />
        </motion.div>
        <motion.div
          className="accuse-stamp"
          initial={{ scale: 3, opacity: 0, rotate: 20 }}
          animate={{ scale: 1, opacity: 1, rotate: -10 }}
          transition={{ delay: 1.05, type: 'spring', stiffness: 500, damping: 14 }}
        >
          <div className={`stamp ${correct ? 'green' : ''}`} style={{ fontSize: 'clamp(44px, 11vw, 84px)' }}>
            {correct ? 'Caught!' : 'Alibi!'}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}
