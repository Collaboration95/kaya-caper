import { createClient, type RealtimeChannel } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import type { Expr } from '../sql/engine'

// The publishable key is designed to ship in the browser; RLS + RPC grants do the guarding.
const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://dfmflkcichlyvwnoauqn.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_6tl589QC6WuZlKylfX9AqA_4X88l5Zf'

export const supabase = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
export const CASE_ID = 42

// ---------- auth ----------
export async function ensureSession(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session.user.id
  const { data: signed, error } = await supabase.auth.signInAnonymously()
  if (error || !signed.user) throw error ?? new Error('anonymous sign-in failed')
  return signed.user.id
}

export async function savePlayer(name: string): Promise<string> {
  const uid = await ensureSession()
  const { error } = await supabase.from('kc_players').upsert({ id: uid, name })
  if (error) throw error
  return uid
}

// ---------- the game ----------
export interface RunResult {
  survivors: number[]
  rows_after: number[]
}

/** Runs the whole chain of WHEREs in Postgres (as the read-only kc_detective role). */
export async function runQueries(history: Expr[], log: boolean): Promise<RunResult> {
  await ensureSession()
  const { data, error } = await supabase.rpc('kc_query', { p_case: CASE_ID, p_history: history, p_log: log })
  if (error) throw error
  return data as RunResult
}

/** Asked only at 0 rows: did the culprit slip through a NULL, and in which query? */
export async function nullHint(history: Expr[]): Promise<{ culprit: number; q: number } | null> {
  const { data, error } = await supabase.rpc('kc_null_hint', { p_case: CASE_ID, p_history: history })
  if (error) throw error
  return (data as { culprit: number; q: number } | null) ?? null
}

export async function accuse(suspect: number, queries: number, ms: number, nullBitten: boolean): Promise<{ correct: boolean; culprit: number }> {
  await ensureSession()
  const { data, error } = await supabase.rpc('kc_accuse', {
    p_case: CASE_ID,
    p_suspect: suspect,
    p_queries: queries,
    p_ms: Math.round(ms),
    p_null_bitten: nullBitten,
  })
  if (error) throw error
  return data as { correct: boolean; culprit: number }
}

// ---------- room: feed, leaderboard, presence ----------
export interface FeedRow {
  id: number
  player_name: string
  where_sql: string
  rows: number
  created_at: string
}

export interface BoardRow {
  user_id: string
  player_name: string
  queries: number
  ms: number
  null_bitten: boolean
  created_at: string
}

export function useRoomFeed(limit = 6) {
  const [items, setItems] = useState<FeedRow[]>([])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    supabase
      .from('kc_queries')
      .select('id, player_name, where_sql, rows, created_at')
      .eq('case_id', CASE_ID)
      .order('created_at', { ascending: false })
      .limit(limit)
      .then(({ data }) => {
        if (!alive) return
        setItems((data as FeedRow[]) ?? [])
        setReady(true)
      })
    const ch: RealtimeChannel = supabase
      .channel(`kc-feed-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kc_queries', filter: `case_id=eq.${CASE_ID}` }, (p) => {
        setItems((xs) => [p.new as FeedRow, ...xs.filter((x) => x.id !== (p.new as FeedRow).id)].slice(0, limit))
      })
      .subscribe()
    return () => {
      alive = false
      supabase.removeChannel(ch)
    }
  }, [limit])
  return { items, ready }
}

/**
 * House detectives: a seeded field so the room never looks empty and there is always a score to chase.
 * They are merged into the real Supabase leaderboard and stats on the client; about half got bitten by NULL.
 * Delete this list to show real players only.
 */
const HOUSE_DETECTIVES: [string, number, number, boolean][] = [
  ['Sergeant Satay', 4, 71_000, false],
  ['Inspector Ondeh', 5, 58_000, true],
  ['Detective Milo Dinosaur', 5, 96_000, false],
  ['Constable Chendol', 6, 64_000, true],
  ['Agent Kopi-O Kosong', 6, 112_000, true],
  ['Sleuth Popiah', 7, 83_000, false],
  ['Corporal Curry Puff', 8, 127_000, true],
  ['Private Pandan', 9, 141_000, true],
  ['Officer Otah', 9, 176_000, false],
  ['Cadet Char Kway', 11, 203_000, true],
]
export const HOUSE_ROWS: BoardRow[] = HOUSE_DETECTIVES.map(([player_name, queries, ms, null_bitten], i) => ({
  user_id: `house-${i}`,
  player_name,
  queries,
  ms,
  null_bitten,
  created_at: '2026-12-10T11:00:00Z',
}))
const byScore = (a: BoardRow, b: BoardRow) => a.queries - b.queries || a.ms - b.ms

export async function fetchLeaderboard(): Promise<BoardRow[]> {
  const { data, error } = await supabase
    .from('kc_leaderboard')
    .select('user_id, player_name, queries, ms, null_bitten, created_at')
    .eq('case_id', CASE_ID)
    .order('queries')
    .order('ms')
    .limit(50)
  if (error) throw error
  return [...((data as BoardRow[]) ?? []), ...HOUSE_ROWS].sort(byScore)
}

/** Calls `onSolve` whenever anyone in the room accuses someone. */
export function useSolveStream(onSolve: () => void) {
  useEffect(() => {
    const ch = supabase
      .channel(`kc-solves-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kc_solves', filter: `case_id=eq.${CASE_ID}` }, () => onSolve())
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [onSolve])
}

export async function fetchStats(): Promise<{ solved: number; bitten: number }> {
  const { data } = await supabase.from('kc_solves').select('won, null_bitten').eq('case_id', CASE_ID).limit(1000)
  const rows = [...((data as { won: boolean; null_bitten: boolean }[]) ?? []), ...HOUSE_ROWS.map((h) => ({ won: true, null_bitten: h.null_bitten }))]
  const won = rows.filter((r) => r.won)
  return { solved: won.length, bitten: rows.length ? Math.round((rows.filter((r) => r.null_bitten).length / rows.length) * 100) : 0 }
}

/** Realtime Presence: how many detectives have the page open right now. */
let presenceChannel: RealtimeChannel | null = null
const presenceListeners = new Set<(n: number) => void>()
let presenceCount = 0
const presenceKey = Math.random().toString(36).slice(2)

export function usePresenceCount(screen: string) {
  const [n, setN] = useState(presenceCount)
  useEffect(() => {
    presenceListeners.add(setN)
    if (!presenceChannel) {
      presenceChannel = supabase.channel('kc-room', { config: { presence: { key: presenceKey } } })
      presenceChannel
        .on('presence', { event: 'sync' }, () => {
          presenceCount = Object.keys(presenceChannel?.presenceState() ?? {}).length
          presenceListeners.forEach((f) => f(presenceCount))
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') presenceChannel?.track({ screen, at: Date.now() })
        })
    } else {
      presenceChannel.track({ screen, at: Date.now() })
    }
    return () => {
      presenceListeners.delete(setN)
    }
  }, [screen])
  return Math.max(1, n)
}
