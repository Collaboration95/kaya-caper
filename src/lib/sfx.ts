// Tiny synthesized sound kit + haptics. No audio files: everything is built from oscillators and noise
// with the Web Audio API, so it costs nothing to load. One mute switch covers sound and vibration.
import { useSyncExternalStore } from 'react'

const KEY = 'kc-muted'
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
})()
const subs = new Set<() => void>()

export function setMuted(m: boolean) {
  muted = m
  try {
    localStorage.setItem(KEY, m ? '1' : '0')
  } catch {
    /* private mode: keep it for this session only */
  }
  subs.forEach((f) => f())
  if (!m) sfx.tap()
}

export function useMuted() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => muted,
  )
}

let ctx: AudioContext | null = null
let noiseBuf: AudioBuffer | null = null

function ac(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function noise(c: AudioContext) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const s = c.createBufferSource()
  s.buffer = noiseBuf
  return s
}

function env(c: AudioContext, t: number, peak: number, attack: number, decay: number) {
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  g.connect(c.destination)
  return g
}

function tone(c: AudioContext, type: OscillatorType, f0: number, f1: number, t: number, dur: number, peak = 0.12) {
  const o = c.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  o.connect(env(c, t, peak, 0.006, dur))
  o.start(t)
  o.stop(t + dur + 0.05)
}

function puff(c: AudioContext, t: number, peak = 0.22) {
  const n = noise(c)
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = 0.8
  f.frequency.setValueAtTime(2400, t)
  f.frequency.exponentialRampToValueAtTime(380, t + 0.22)
  n.connect(f)
  f.connect(env(c, t, peak, 0.01, 0.24))
  n.start(t)
  n.stop(t + 0.3)
}

export function buzz(pattern: number | number[]) {
  if (muted) return
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* not supported */
  }
}

export const sfx = {
  /** chip tap: a soft wooden tick */
  tap() {
    const c = ac()
    if (!c) return
    tone(c, 'triangle', 900, 620, c.currentTime, 0.05, 0.07)
    buzz(8)
  },
  /** survivors poofing: a ripple of puffs, more faces = more puffs */
  poof(count: number) {
    const c = ac()
    if (!c || count <= 0) return
    const n = Math.min(6, Math.max(1, Math.ceil(count / 6)))
    for (let i = 0; i < n; i++) puff(c, c.currentTime + 0.12 + i * 0.07, 0.2 - i * 0.02)
    buzz(n > 3 ? [18, 40, 18] : 18)
  },
  /** 0 rows: a sad descending bwomp */
  zero() {
    const c = ac()
    if (!c) return
    tone(c, 'sawtooth', 220, 70, c.currentTime + 0.05, 0.5, 0.08)
    buzz([60, 50, 90])
  },
  /** the NULL reveal: a spooky violet shimmer */
  mystery() {
    const c = ac()
    if (!c) return
    const t = c.currentTime
    ;[523, 659, 784, 1047].forEach((f, i) => tone(c, 'sine', f, f * 0.98, t + i * 0.09, 0.45, 0.05))
  },
  /** handcuffs slamming shut: thud + two metal clinks */
  clank() {
    const c = ac()
    if (!c) return
    const t = c.currentTime
    tone(c, 'sine', 160, 45, t, 0.22, 0.35)
    puff(c, t, 0.12)
    ;[1840, 2630].forEach((f, i) => {
      tone(c, 'square', f, f * 0.97, t + 0.03 + i * 0.07, 0.12, 0.05)
      tone(c, 'triangle', f * 1.51, f * 1.5, t + 0.03 + i * 0.07, 0.18, 0.04)
    })
    buzz([30, 60, 120])
  },
  /** case closed: a happy little arpeggio */
  win() {
    const c = ac()
    if (!c) return
    const t = c.currentTime
    ;[523, 659, 784, 1047].forEach((f, i) => tone(c, 'triangle', f, f, t + i * 0.1, 0.22, 0.09))
  },
  /** wrong accusation: two flat honks */
  wrong() {
    const c = ac()
    if (!c) return
    const t = c.currentTime
    tone(c, 'square', 196, 180, t, 0.18, 0.06)
    tone(c, 'square', 147, 130, t + 0.22, 0.3, 0.06)
    buzz([80, 60, 80])
  },
}
