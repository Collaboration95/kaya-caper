import { motion } from 'framer-motion'
import { Kopi } from '../art/Kopi'
import { Crumbs } from '../art/Props'
import { CASE } from '../data/case'

export function Briefing({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <div className="screen brief">
      <motion.div
        className="folder"
        initial={{ y: 60, rotate: 4, opacity: 0 }}
        animate={{ y: 0, rotate: -1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 180, damping: 18 }}
      >
        <div className="folder-tab">CASE #{CASE.number}</div>
        <div className="folder-body">
          <div className="paperclip" />
          <div className="brief-top">
            <div>
              <div className="eyebrow">Briefing for {name}</div>
              <h1 className="display brief-title">{CASE.title}</h1>
              <dl className="facts">
                <div><dt>Where</dt><dd>{CASE.place}</dd></div>
                <div><dt>When</dt><dd>Tonight, {CASE.time}</dd></div>
                <div><dt>Stolen</dt><dd>1× kaya toast (the last one)</dd></div>
              </dl>
            </div>
            <motion.div className="polaroid" initial={{ rotate: 14, scale: 0.7, opacity: 0 }} animate={{ rotate: 5, scale: 1, opacity: 1 }} transition={{ delay: 0.35, type: 'spring' }}>
              <Crumbs />
              <span>exhibit A: crumbs</span>
            </motion.div>
          </div>

          <div className="steps">
            {[
              ['🗣️', 'Clues drop every few seconds', 'Witnesses talk. Read carefully — words like NOT matter.'],
              ['🧩', 'Tap chips into a WHERE', 'column · operator · value, chained with AND / OR / NOT.'],
              ['💨', 'Wrong faces poof', 'Survivors stay on the board. Accuse when one is left.'],
            ].map(([e, t, d], i) => (
              <motion.div key={t} className="step" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.5 + i * 0.12 }}>
                <span className="step-e">{e}</span>
                <div>
                  <b>{t}</b>
                  <p>{d}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="score-note">
            <span>🏆 Score = <b>fewest queries</b>, then <b>fastest time</b></span>
            <span className="mono" style={{ fontSize: 12, opacity: 0.7 }}>your queries run as role <b>detective</b> (SELECT only). the answer table is RLS-locked.</span>
          </div>
        </div>
      </motion.div>

      <div className="brief-cta">
        <Kopi className="brief-kopi" mood="smug" />
        <div className="bubble">Trust the data, detective. Not your eyes.</div>
        <button className="btn yolk" onClick={onOpen}>Open the board →</button>
      </div>
    </div>
  )
}
