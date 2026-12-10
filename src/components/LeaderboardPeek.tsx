import { useCallback, useEffect, useState } from 'react'
import { fmtTime } from '../data/players'
import { fetchLeaderboard, HOUSE_ROWS, useSolveStream, type BoardRow } from '../lib/api'

/** Top of tonight's room plus a one-tap challenge: "beat X in N queries". */
export function LeaderboardPeek({ onChallenge, onBoard, top = 3 }: { onChallenge: () => void; onBoard: () => void; top?: number }) {
  // start from the house field so the card never flashes empty, then swap in the live board
  const [rows, setRows] = useState<BoardRow[]>(() => HOUSE_ROWS.slice(0, top))
  const load = useCallback(() => {
    fetchLeaderboard()
      .then((r) => setRows(r))
      .catch(() => {})
  }, [])
  useEffect(load, [load])
  useSolveStream(load)

  const best = rows[0]
  return (
    <div className="peek card">
      <button className="peek-head" onClick={onBoard} aria-label="Open the full leaderboard">
        <span className="eyebrow" style={{ color: 'var(--ink)' }}>🏆 Tonight’s top detectives</span>
        <span className="peek-all">all ›</span>
      </button>
      <ol className="peek-list">
        {rows.slice(0, top).map((r, i) => (
          <li key={r.user_id}>
            <span className="peek-rank">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
            <span className="peek-name">{r.player_name}</span>
            {r.null_bitten && <span className="peek-ghost" title="bitten by NULL">👻</span>}
            <span className="peek-q mono">{r.queries}q</span>
            <span className="peek-t mono">{fmtTime(r.ms)}</span>
          </li>
        ))}
      </ol>
      {best && (
        <button className="peek-challenge" onClick={onChallenge}>
          <span>
            🎯 <b>Challenge:</b> beat {best.player_name.split(' ').slice(-1)[0]}’s <b>{best.queries} queries</b>
          </span>
          <span className="peek-go">Play →</span>
        </button>
      )}
    </div>
  )
}
