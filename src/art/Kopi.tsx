import { useId } from 'react'

const INK = '#2B1A12'

export type KopiMood = 'normal' | 'shock' | 'happy' | 'smug'

/** Detective Kopi: a kopi cup in a deerstalker, holding a magnifying glass. */
export function Kopi({ mood = 'normal', className, glass = true }: { mood?: KopiMood; className?: string; glass?: boolean }) {
  const id = useId().replace(/:/g, '')
  const check = `check-${id}`
  const s = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  return (
    <svg viewBox="0 0 220 240" className={className} role="img" aria-label="Detective Kopi">
      <defs>
        <pattern id={check} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <rect width="14" height="14" fill="#D9A866" />
          <rect width="7" height="14" fill="#A8703A" opacity="0.45" />
          <rect width="14" height="7" fill="#A8703A" opacity="0.45" />
          <path d="M0 3.5 h14 M3.5 0 v14" stroke="#6E3F1C" strokeWidth="1" opacity="0.35" />
        </pattern>
      </defs>

      {/* steam */}
      <g className="kopi-steam" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.9">
        <path d="M176 92 q-8 -12 0 -22 q8 -10 0 -22" />
        <path d="M190 100 q-6 -9 0 -17 q6 -8 0 -16" opacity="0.7" />
      </g>

      {/* saucer */}
      <ellipse cx="112" cy="214" rx="86" ry="16" fill="#FFFAEE" {...s} />
      <ellipse cx="112" cy="210" rx="56" ry="8" fill="#000" opacity="0.08" />

      {/* handle */}
      <path d="M164 132 q34 -6 32 26 q-2 26 -36 26" fill="none" stroke={INK} strokeWidth="22" strokeLinecap="round" />
      <path d="M164 132 q34 -6 32 26 q-2 26 -36 26" fill="none" stroke="#FFFAEE" strokeWidth="12" strokeLinecap="round" />

      {/* cup */}
      <path d="M50 112 L62 192 Q64 206 80 206 L144 206 Q160 206 162 192 L174 112 Z" fill="#FFFAEE" {...s} />
      <path d="M58 178 L166 178 L164 192 L60 192 Z" fill="#23B26D" />
      <path d="M58 178 L166 178 M60 192 L164 192" stroke={INK} strokeWidth="3" />
      <path d="M66 124 L74 182" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.9" />

      {/* face */}
      <g className={mood === 'normal' || mood === 'smug' ? 'kopi-blink' : undefined} style={{ transformOrigin: '112px 146px' }}>
        {mood === 'happy' ? (
          <path d="M84 148 q9 -12 18 0 M122 148 q9 -12 18 0" fill="none" {...s} />
        ) : mood === 'smug' ? (
          <g>
            <path d="M84 144 h18 M122 144 h18" {...s} />
            <circle cx="95" cy="150" r="5" fill={INK} />
            <circle cx="133" cy="150" r="5" fill={INK} />
          </g>
        ) : (
          <g>
            <ellipse cx="93" cy="146" rx="11" ry="13" fill="#fff" {...s} strokeWidth="4" />
            <ellipse cx="131" cy="146" rx="11" ry="13" fill="#fff" {...s} strokeWidth="4" />
            <circle cx={mood === 'shock' ? 93 : 95} cy="148" r={mood === 'shock' ? 3.5 : 6.5} fill={INK} />
            <circle cx={mood === 'shock' ? 131 : 133} cy="148" r={mood === 'shock' ? 3.5 : 6.5} fill={INK} />
            {mood !== 'shock' && (
              <g fill="#fff">
                <circle cx="97.5" cy="145" r="2.2" />
                <circle cx="135.5" cy="145" r="2.2" />
              </g>
            )}
          </g>
        )}
      </g>
      <ellipse cx="78" cy="166" rx="8" ry="5" fill="#FF9E8A" opacity="0.7" />
      <ellipse cx="146" cy="166" rx="8" ry="5" fill="#FF9E8A" opacity="0.7" />
      {mood === 'shock' ? (
        <ellipse cx="112" cy="168" rx="6" ry="7" fill={INK} />
      ) : mood === 'happy' ? (
        <path d="M100 162 Q112 178 124 162 Z" fill="#6E2A1E" {...s} strokeWidth="4" />
      ) : mood === 'smug' ? (
        <path d="M102 166 Q114 172 124 162" fill="none" {...s} strokeWidth="4" />
      ) : (
        <path d="M103 164 Q112 172 121 164" fill="none" {...s} strokeWidth="4" />
      )}

      {/* kopi surface peeking under the hat */}
      <path d="M52 114 Q112 128 172 114" fill="none" stroke="#7A4A2E" strokeWidth="6" strokeLinecap="round" />

      {/* deerstalker */}
      <g>
        <path d="M30 118 Q44 100 68 100 L74 116 Q50 120 30 118 Z" fill={`url(#${check})`} {...s} strokeWidth="4.5" />
        <path d="M194 116 Q180 100 156 100 L150 116 Q174 120 194 116 Z" fill={`url(#${check})`} {...s} strokeWidth="4.5" />
        <path d="M54 114 Q52 52 112 48 Q172 52 170 114 Q112 124 54 114 Z" fill={`url(#${check})`} {...s} />
        <path d="M56 104 Q112 116 168 104 L170 114 Q112 124 54 114 Z" fill="#6E3F1C" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
        {/* ear flaps tied up */}
        <path d="M70 82 Q62 62 82 58 Q88 74 70 82 Z" fill={`url(#${check})`} {...s} strokeWidth="4" />
        <path d="M154 82 Q162 62 142 58 Q136 74 154 82 Z" fill={`url(#${check})`} {...s} strokeWidth="4" />
        <path d="M104 46 q-14 -14 -18 0 q4 8 18 0 M120 46 q14 -14 18 0 q-4 8 -18 0" fill="#6E3F1C" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="112" cy="46" r="5" fill="#6E3F1C" stroke={INK} strokeWidth="3.5" />
        <path d="M80 70 Q96 58 112 58" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.45" />
      </g>

      {/* magnifying glass */}
      {glass && (
        <g className="kopi-glass">
          <path d="M58 168 Q48 176 44 186" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M40 182 L18 212" stroke={INK} strokeWidth="13" strokeLinecap="round" />
          <path d="M40 182 L18 212" stroke="#8A5A2B" strokeWidth="7" strokeLinecap="round" />
          <circle cx="50" cy="160" r="26" fill="#CFEFFF" fillOpacity="0.55" stroke={INK} strokeWidth="5" />
          <circle cx="50" cy="160" r="21" fill="none" stroke="#FFC23D" strokeWidth="4" />
          <path d="M38 150 Q42 142 50 141" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
}
