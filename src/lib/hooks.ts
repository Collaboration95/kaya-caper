import { useCallback, useEffect, useRef, useState } from 'react'

/** Adds the `.shake` class for one animation cycle without remounting children. */
export function useShake(ms = 460): [string, () => void] {
  const [on, setOn] = useState(false)
  const t = useRef<number | undefined>(undefined)
  const trigger = useCallback(() => {
    setOn(false)
    requestAnimationFrame(() => setOn(true))
    window.clearTimeout(t.current)
    t.current = window.setTimeout(() => setOn(false), ms)
  }, [ms])
  useEffect(() => () => window.clearTimeout(t.current), [])
  return [on ? 'shake' : '', trigger]
}

export function useNow(running: boolean, start: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!running) return
    const i = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(i)
  }, [running])
  return Math.max(0, now - start)
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}
