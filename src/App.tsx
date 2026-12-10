import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import { THIEF_ID } from './data/suspects'
import { Attract } from './screens/Attract'
import { Board, type GameResult } from './screens/Board'
import { Briefing } from './screens/Briefing'
import { Join } from './screens/Join'
import { Leaderboard } from './screens/Leaderboard'
import { Result } from './screens/Result'

type Screen = 'home' | 'join' | 'brief' | 'board' | 'result' | 'leaderboard'
const SCREENS: Screen[] = ['home', 'join', 'brief', 'board', 'result', 'leaderboard']

const fromHash = (): Screen => {
  const h = window.location.hash.replace(/^#\/?/, '') as Screen
  return SCREENS.includes(h) ? h : 'home'
}

// Lets each screen be opened directly (e.g. #/result) while prototyping.
const DEMO_RESULT: GameResult = { win: true, accusedId: THIEF_ID, culpritId: THIEF_ID, queries: 5, ms: 63_000, nullBitten: true, fixed: true }

export default function App() {
  const [screen, setScreen] = useState<Screen>(fromHash)
  const [name, setName] = useState('Inspector Kaya Puff')
  const [result, setResult] = useState<GameResult | null>(null)
  const [round, setRound] = useState(0)

  const go = useCallback((s: Screen) => {
    window.location.hash = s === 'home' ? '' : `/${s}`
    setScreen(s)
    window.scrollTo({ top: 0 })
  }, [])

  useEffect(() => {
    const on = () => setScreen(fromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const again = () => {
    setRound((r) => r + 1)
    go('brief')
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        <motion.div
          key={screen + round}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.25 }}
        >
          {screen === 'home' && <Attract onStart={() => go('join')} onBoard={() => go('leaderboard')} />}
          {screen === 'join' && (
            <Join
              onBack={() => go('home')}
              onJoined={(n) => {
                setName(n)
                go('brief')
              }}
            />
          )}
          {screen === 'brief' && <Briefing name={name} onOpen={() => go('board')} />}
          {screen === 'board' && (
            <Board
              name={name}
              onFinish={(r) => {
                setResult(r)
                go('result')
              }}
            />
          )}
          {screen === 'result' && <Result result={result ?? DEMO_RESULT} name={name} onBoard={() => go('leaderboard')} onAgain={again} />}
          {screen === 'leaderboard' && <Leaderboard onHome={() => go('home')} onAgain={again} />}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  )
}
