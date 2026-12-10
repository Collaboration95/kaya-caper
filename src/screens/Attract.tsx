import { motion } from 'framer-motion'
import { Kopi } from '../art/Kopi'
import { DemoBoard } from '../components/DemoBoard'
import { HeroScene } from '../components/HeroScene'
import { LeaderboardPeek } from '../components/LeaderboardPeek'
import { Logo } from '../components/Logo'
import { Ticker } from '../components/Ticker'
import { useMediaQuery } from '../lib/hooks'
import { usePresenceCount } from '../lib/api'

export function Attract({ onStart, onBoard }: { onStart: () => void; onBoard: () => void }) {
  const wide = useMediaQuery('(min-width: 960px)')
  // Phones get one simple looping story instead of the busy self-playing board (laptops keep the board).
  const phone = useMediaQuery('(max-width: 599px)')
  const live = usePresenceCount('home')
  return (
    <div className="attract">
      <section className="hero">
        <div className="hero-copy">
          <motion.div initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="pill" style={{ alignSelf: 'flex-start' }}>
            <span className="live-dot" /> LIVE · {live} {live === 1 ? 'detective' : 'detectives'} on case #042
          </motion.div>
          <div className="hero-brand">
            <motion.div initial={{ scale: 0.6, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: -3, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
              <Logo size={wide ? 86 : 54} />
            </motion.div>
            {!phone && <Kopi className="hero-kopi bob" />}
          </div>
          <h1 className="tagline">
            {phone ? (
              <>
                Catch the <mark>kaya toast</mark> thief with <code>WHERE</code> clauses.
              </>
            ) : (
              <>
                Someone nicked the <mark>last kaya toast</mark>. 64 hawker suspects. Catch the thief with <code>WHERE</code> clauses.
              </>
            )}
          </h1>
          <LeaderboardPeek onChallenge={onStart} onBoard={onBoard} />
          <ol className="how">
            <li><b>1</b> A witness drops a clue</li>
            <li><b>2</b> Tap chips into a WHERE</li>
            <li><b>3</b> Faces poof. Cuff the last one.</li>
          </ol>
          <div className="hero-cta">
            <button className="btn" onClick={onStart}>Join the case →</button>
            <span className="hero-note">No sign-up · 60 seconds · beware of NULL</span>
          </div>
        </div>
        <div className="hero-demo">
          {phone ? <HeroScene /> : <DemoBoard />}
        </div>
      </section>
      {!phone && <Ticker />}
      <footer className="foot">
        <span>Runs on <b>Supabase</b>: Postgres (read-only role + RLS) · Realtime room feed · Anonymous Auth</span>
        <button className="linkish" onClick={onBoard}>Leaderboard ↗</button>
      </footer>
      <div className="sticky-cta">
        <button className="btn block" onClick={onStart}>Join the case →</button>
        {phone && <span className="sticky-note">No sign-up · 60 seconds</span>}
      </div>
    </div>
  )
}
