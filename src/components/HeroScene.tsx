import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Handcuffs, KayaToast } from '../art/Props'
import { SuspectArt } from '../art/SuspectArt'
import { SUSPECTS, THIEF_ID } from '../data/suspects'

// The phone landing's one-glance story, on a loop:
// the thief schemes behind a stall → a magnifying glass sweeps → it finds them → cuffs.
type Beat = 'scheme' | 'search' | 'found' | 'caught'
const BEATS: [Beat, number][] = [
  ['scheme', 2200],
  ['search', 2200],
  ['found', 1100],
  ['caught', 2300],
]
const CAPTION: Record<Beat, string> = {
  scheme: 'Someone’s hiding the last kaya toast…',
  search: 'Your WHERE clauses close in…',
  found: 'Found you!',
  caught: 'Case closed. Your turn.',
}

const thief = SUSPECTS[THIEF_ID]

export function HeroScene() {
  const [i, setI] = useState(0)
  const beat = BEATS[i][0]
  useEffect(() => {
    const t = setTimeout(() => setI((n) => (n + 1) % BEATS.length), BEATS[i][1])
    return () => clearTimeout(t)
  }, [i])

  const spotted = beat === 'found' || beat === 'caught'

  return (
    <div className="scene card" aria-label="A thief hides behind a hawker stall until a magnifying glass finds them">
      <div className="scene-stage">
        {/* the thief: peeks over the counter, shifty, clutching the toast */}
        <motion.div
          className="scene-thief"
          animate={
            beat === 'scheme'
              ? { y: [38, 6, 6, 38], x: [0, -6, 6, 0], rotate: [0, -4, 4, 0] }
              : beat === 'search'
                ? { y: 30, x: 0, rotate: 0 }
                : beat === 'found'
                  ? { y: [30, -14, -4], rotate: [0, -6, 0] }
                  : { y: -4, rotate: 0 }
          }
          transition={beat === 'scheme' ? { duration: 2.2, times: [0, 0.25, 0.75, 1], ease: 'easeInOut' } : { duration: 0.45, ease: 'easeOut' }}
        >
          <SuspectArt s={thief} bg={false} />
          <motion.div
            className="scene-toast"
            animate={beat === 'caught' ? { y: -70, x: 60, rotate: 40, opacity: 0 } : { y: 0, x: 0, rotate: [-12, -4, -12], opacity: 1 }}
            transition={beat === 'caught' ? { duration: 0.7 } : { duration: 1.1, repeat: Infinity }}
          >
            <KayaToast />
          </motion.div>
          <AnimatePresence>
            {beat === 'scheme' && (
              <motion.span key="hehe" className="scene-bubble" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ delay: 0.6 }}>
                hehe…
              </motion.span>
            )}
            {beat === 'found' && (
              <motion.span key="bang" className="scene-bubble bang" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                !!
              </motion.span>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {beat === 'caught' && (
              <motion.div
                key="cuffs"
                className="scene-cuffs"
                initial={{ y: -200, rotate: -50, scale: 2 }}
                animate={{ y: 0, rotate: -10, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 520, damping: 16 }}
              >
                <Handcuffs />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* the hawker stall the thief hides behind */}
        <div className="scene-stall" aria-hidden>
          <div className="scene-awning" />
          <div className="scene-counter">
            <span>KOPI · TOAST</span>
          </div>
        </div>

        {/* the magnifying glass sweeps, misses, then locks on */}
        <motion.div
          className={`scene-lens ${spotted ? 'locked' : ''}`}
          aria-hidden
          initial={false}
          animate={
            beat === 'scheme'
              ? { x: '-130%', y: 10, opacity: 0 }
              : beat === 'search'
                ? { x: ['-130%', '60%', '-40%', '0%'], y: [10, -6, 14, -18], opacity: 1 }
                : { x: '0%', y: -18, opacity: 1, scale: [1, 1.12, 1] }
          }
          transition={beat === 'search' ? { duration: 2.2, times: [0, 0.4, 0.75, 1], ease: 'easeInOut' } : { duration: 0.4 }}
        >
          <div className="scene-glass" />
          <div className="scene-handle" />
        </motion.div>

        <AnimatePresence>
          {beat === 'caught' && (
            <motion.div
              key="stamp"
              className="scene-stamp stamp green"
              initial={{ scale: 2.6, opacity: 0, rotate: 18 }}
              animate={{ scale: 1, opacity: 1, rotate: -10 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.35, type: 'spring', stiffness: 480, damping: 14 }}
            >
              Caught!
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={beat} className="scene-caption" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -6, opacity: 0 }} transition={{ duration: 0.2 }}>
          {CAPTION[beat]}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}
