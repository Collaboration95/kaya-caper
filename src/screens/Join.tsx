import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import { Kopi } from '../art/Kopi'
import { randomDetective } from '../data/players'
import { Logo } from '../components/Logo'
import { savePlayer } from '../lib/api'

export function Join({ onJoined, onBack }: { onJoined: (name: string) => void; onBack: () => void }) {
  const [name, setName] = useState(randomDetective)
  const [spin, setSpin] = useState(0)
  const [alts] = useState(() => [randomDetective(), randomDetective(), randomDetective()])
  const [stage, setStage] = useState<'pick' | 'auth' | 'done'>('pick')
  const [uid, setUid] = useState<string | null>(null)
  const [authErr, setAuthErr] = useState(false)

  const reroll = () => {
    setSpin((s) => s + 1)
    setName(randomDetective())
  }
  const go = async () => {
    setStage('auth')
    const t0 = Date.now()
    try {
      setUid(await savePlayer(name))
    } catch {
      setAuthErr(true) // still playable: the board falls back to the in-browser engine
    }
    // keep the badge moment readable even when auth is instant
    setTimeout(() => setStage('done'), Math.max(0, 700 - (Date.now() - t0)))
    setTimeout(() => onJoined(name), Math.max(0, 1500 - (Date.now() - t0)))
  }

  return (
    <div className="screen join">
      <button className="back" onClick={onBack}>← back</button>
      <Logo size={40} small stacked={false} />
      <div className="join-stage">
        <Kopi className="join-kopi bob" mood={stage === 'done' ? 'happy' : 'normal'} />
        <div className="bubble">
          {stage === 'pick' ? 'Every detective needs a name. Here’s yours:' : stage === 'auth' ? 'Pinning your badge…' : `Welcome aboard, ${name.split(' ')[0]}!`}
        </div>
      </div>

      <motion.div className="badge card" animate={stage === 'done' ? { rotate: [0, -4, 3, 0], scale: [1, 1.05, 1] } : {}}>
        <div className="badge-top">
          <span className="eyebrow" style={{ color: '#fff' }}>Hawker Police Dept.</span>
          <span className="eyebrow" style={{ color: 'var(--yolk)' }}>#{String(1000 + name.length * 37).slice(-4)}</span>
        </div>
        <div className="badge-body">
          <div className="badge-star">★</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={name}
              className="badge-name display"
              initial={{ y: 30, opacity: 0, rotateX: 80 }}
              animate={{ y: 0, opacity: 1, rotateX: 0 }}
              exit={{ y: -30, opacity: 0, rotateX: -80 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
            >
              {name}
            </motion.div>
          </AnimatePresence>
          <motion.button className="dice" onClick={reroll} animate={{ rotate: spin * 360 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} aria-label="Reroll name" disabled={stage !== 'pick'}>
            🎲
          </motion.button>
        </div>
        <div className="alts">
          {alts.map((a) => (
            <button key={a} className="chip col" style={{ fontFamily: 'var(--body)', fontSize: 13 }} onClick={() => setName(a)} disabled={stage !== 'pick'}>
              {a}
            </button>
          ))}
        </div>
      </motion.div>

      <button className="btn" onClick={go} disabled={stage !== 'pick'} style={{ minWidth: 260 }}>
        {stage === 'pick' ? 'I’m on the case →' : stage === 'auth' ? 'Signing in…' : 'Badge issued ✓'}
      </button>

      <div className="auth-line mono">
        <span className={stage === 'pick' ? '' : 'ok'}>{stage === 'pick' ? '○' : stage === 'auth' ? '◌' : '●'}</span>
        supabase.auth.signInAnonymously()
        {stage === 'done' && (authErr ? <span> → offline, playing locally</span> : <span className="ok"> → uid {uid?.slice(0, 4)}…{uid?.slice(-3)} ✓</span>)}
      </div>
      <p className="fine">No email. No password. One tap.</p>
    </div>
  )
}
