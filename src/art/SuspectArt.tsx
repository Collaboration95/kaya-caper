import { memo } from 'react'
import { SHIRT_FILL, STALL_META, type Suspect } from '../data/suspects'

const INK = '#2B1A12'
const SW = 2.4

const ink = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

function Awning({ color }: { color: string }) {
  const stripes = []
  for (let i = 0; i < 10; i++) {
    const fill = i % 2 === 0 ? color : '#FFFDF6'
    stripes.push(<rect key={`r${i}`} x={i * 10} y={0} width={10} height={11} fill={fill} />)
    stripes.push(<circle key={`c${i}`} cx={i * 10 + 5} cy={11} r={5} fill={fill} />)
  }
  return (
    <g>
      {stripes}
      <path d="M0 11 h100" stroke={INK} strokeWidth={1.2} opacity={0.18} />
    </g>
  )
}

function Hair({ s }: { s: Suspect }) {
  const c = s.look.hairColor
  const p = { fill: c, ...ink }
  switch (s.look.hair) {
    case 'bald':
      return <path d="M36 26 Q42 20 50 20" stroke="#fff" strokeWidth={3} opacity={0.55} fill="none" strokeLinecap="round" />
    case 'bowl':
      return <path d="M26.5 42 Q25 16 50 16 Q75 16 73.5 42 Q70 31 60 30 Q50 34 40 30 Q30 31 26.5 42 Z" {...p} />
    case 'bun':
      return (
        <g>
          <circle cx={50} cy={13} r={8} {...p} />
          <path d="M27 40 Q26 17 50 17 Q74 17 73 40 Q66 28 50 28 Q34 28 27 40 Z" {...p} />
        </g>
      )
    case 'spiky':
      return <path d="M28 38 L29 23 L36 27 L39 15 L46 24 L51 12 L56 24 L63 15 L65 27 L71 22 L72 38 Q62 28 50 28 Q38 28 28 38 Z" {...p} />
    case 'perm':
      return (
        <g>
          {[
            [30, 32], [33, 23], [41, 17], [50, 15], [59, 17], [67, 23], [70, 32],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={7.5} {...p} />
          ))}
        </g>
      )
    case 'part':
      return <path d="M27 40 Q25 17 50 17 Q75 17 73 40 Q71 29 60 26 Q46 32 27 40 Z" {...p} />
    case 'pony':
      return (
        <g>
          <path d="M70 26 Q86 30 80 50 Q76 42 70 40 Z" {...p} />
          <path d="M27 40 Q26 17 50 17 Q74 17 73 40 Q66 29 50 29 Q34 29 27 40 Z" {...p} />
        </g>
      )
  }
}

function Hat({ s }: { s: Suspect }) {
  const c = s.look.hatColor
  switch (s.hat) {
    case 'cap':
      return (
        <g>
          <path d="M27 34 Q27 12 50 12 Q73 12 73 34 Z" fill={c} {...ink} />
          <path d="M52 31 L84 32 Q89 34 84 37 L52 36 Z" fill={c} {...ink} />
          <circle cx={50} cy={12.5} r={2.5} fill={c} {...ink} />
          <path d="M38 18 Q44 14 50 14" stroke="#fff" strokeWidth={2} opacity={0.5} fill="none" strokeLinecap="round" />
        </g>
      )
    case 'bucket':
      return (
        <g>
          <path d="M32 31 Q33 9 50 9 Q67 9 68 31 Z" fill={c} {...ink} />
          <rect x={32} y={25} width={36} height={6} fill={INK} opacity={0.25} />
          <path d="M19 37 Q50 22 81 37 Q84 41 78 41 Q50 31 22 41 Q16 41 19 37 Z" fill={c} {...ink} />
          <path d="M38 15 Q44 11 50 11" stroke="#fff" strokeWidth={2} opacity={0.5} fill="none" strokeLinecap="round" />
        </g>
      )
    case 'chef':
      return (
        <g>
          <circle cx={39} cy={12} r={10} fill="#fff" {...ink} />
          <circle cx={61} cy={12} r={10} fill="#fff" {...ink} />
          <circle cx={50} cy={7} r={11} fill="#fff" {...ink} />
          <rect x={33} y={14} width={34} height={14} rx={2} fill="#fff" {...ink} />
          <path d="M40 18 v6 M50 18 v6 M60 18 v6" stroke={INK} strokeWidth={1.2} opacity={0.3} />
        </g>
      )
    case 'beanie':
      return (
        <g>
          <circle cx={50} cy={9} r={5.5} fill="#fff" {...ink} />
          <path d="M27 35 Q27 12 50 12 Q73 12 73 35 Z" fill={c} {...ink} />
          <rect x={26} y={28} width={48} height={9} rx={3} fill={c} {...ink} />
          <path d="M32 29.5 v6 M38 29.5 v6 M44 29.5 v6 M50 29.5 v6 M56 29.5 v6 M62 29.5 v6 M68 29.5 v6" stroke={INK} strokeWidth={1.2} opacity={0.35} />
        </g>
      )
    case 'none':
      return null
  }
}

function Eyes({ s }: { s: Suspect }) {
  const y = 44
  switch (s.look.eyes) {
    case 'dot':
      return (
        <g>
          {[41, 59].map((x) => (
            <g key={x}>
              <circle cx={x} cy={y} r={2.9} fill={INK} />
              <circle cx={x + 0.9} cy={y - 1} r={0.9} fill="#fff" />
            </g>
          ))}
        </g>
      )
    case 'happy':
      return <path d={`M37.5 ${y + 1} Q41 ${y - 4} 44.5 ${y + 1} M55.5 ${y + 1} Q59 ${y - 4} 62.5 ${y + 1}`} fill="none" {...ink} />
    case 'sleepy':
      return <path d={`M37.5 ${y} Q41 ${y + 3} 44.5 ${y} M55.5 ${y} Q59 ${y + 3} 62.5 ${y}`} fill="none" {...ink} />
    case 'wide':
      return (
        <g>
          {[41, 59].map((x) => (
            <g key={x}>
              <circle cx={x} cy={y} r={4} fill="#fff" stroke={INK} strokeWidth={1.6} />
              <circle cx={x + 0.6} cy={y + 0.4} r={2.1} fill={INK} />
            </g>
          ))}
        </g>
      )
  }
}

function Mouth({ s }: { s: Suspect }) {
  switch (s.look.mouth) {
    case 'smile':
      return <path d="M45 54 Q50 58.5 55 54" fill="none" {...ink} />
    case 'o':
      return <ellipse cx={50} cy={55.5} rx={2.4} ry={2.9} fill={INK} />
    case 'grin':
      return (
        <g>
          <path d="M43.5 52.5 Q50 61 56.5 52.5 Z" fill="#6E2A1E" {...ink} strokeWidth={2} />
          <path d="M45 53.2 h10" stroke="#fff" strokeWidth={1.6} />
        </g>
      )
    case 'flat':
      return <path d="M46 55 h8" fill="none" {...ink} />
    case 'tongue':
      return (
        <g>
          <path d="M45 53.5 Q50 58 55 53.5" fill="none" {...ink} />
          <path d="M49 56.2 q1.5 3.2 3 0" fill="#F27C7C" stroke={INK} strokeWidth={1.3} />
        </g>
      )
  }
}

function Feet({ s }: { s: Suspect }) {
  if (s.slippers) {
    return (
      <g>
        {[43.5, 56.5].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={102.5} rx={7.5} ry={3.1} fill={s.look.slipperColor} {...ink} strokeWidth={1.8} />
            <path d={`M${x - 3.5} 101.5 L${x} 98.6 L${x + 3.5} 101.5`} fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" />
          </g>
        ))}
      </g>
    )
  }
  return (
    <g>
      {[43.5, 56.5].map((x) => (
        <path key={x} d={`M${x - 6.5} 104 Q${x - 6.5} 97 ${x} 97 Q${x + 6.5} 97 ${x + 6.5} 104 Z`} fill="#3B2A22" {...ink} strokeWidth={1.8} />
      ))}
    </g>
  )
}

function Extra({ s, bw }: { s: Suspect; bw: number }) {
  switch (s.look.extra) {
    case 'towel':
      return (
        <g>
          <path d={`M${50 + bw - 12} 61 Q${50 + bw - 2} 60 ${50 + bw + 1} 66 L${50 + bw - 2} 86 L${50 + bw - 9} 86 L${50 + bw - 8} 68 Z`} fill="#FFFDF6" {...ink} strokeWidth={1.8} />
          <path d={`M${50 + bw - 8.5} 76 h7 M${50 + bw - 8.5} 80 h6.5`} stroke="#E8473A" strokeWidth={1.6} />
        </g>
      )
    case 'kopi':
      return (
        <g transform={`translate(${50 - bw - 13} 76)`}>
          <path d="M0 0 h9 l-1 10 h-7 z" fill="#FFFDF6" {...ink} strokeWidth={1.6} />
          <ellipse cx={4.5} cy={0.6} rx={4.3} ry={1.3} fill="#7A4A2E" />
          <path d="M9 2.5 q3.5 0.5 2.4 3.6 q-0.8 1.8 -2.8 1.4" fill="none" stroke={INK} strokeWidth={1.4} />
        </g>
      )
    case 'tissue':
      return (
        <g transform={`translate(${50 + bw - 2} 78)`}>
          <rect x={0} y={0} width={11} height={7.5} rx={1.6} fill="#FFFDF6" {...ink} strokeWidth={1.5} />
          <rect x={0.8} y={2.6} width={9.4} height={2.4} fill="#4B8FE8" />
        </g>
      )
    default:
      return null
  }
}

export interface SuspectArtProps {
  s: Suspect
  bg?: boolean
  className?: string
  title?: boolean
}

export const SuspectArt = memo(function SuspectArt({ s, bg = true, className, title }: SuspectArtProps) {
  const bw = s.look.chubby ? 20 : 16
  const skin = s.look.skin
  const shirt = SHIRT_FILL[s.shirt]
  const meta = s.stall ? STALL_META[s.stall] : null
  const headR = s.look.chubby ? 24 : 23
  return (
    <svg viewBox="0 0 100 112" className={className} role="img" aria-label={s.name}>
      {title && <title>{s.name}</title>}
      {bg && (
        <g>
          <rect width={100} height={112} fill={meta ? meta.tint : '#FFF8E8'} />
          {meta && <Awning color={meta.sign} />}
          <rect y={92} width={100} height={20} fill="#000" opacity={0.05} />
        </g>
      )}
      <ellipse cx={50} cy={105} rx={23} ry={3.4} fill="#000" opacity={0.12} />

      {/* legs + shorts */}
      <rect x={40} y={84} width={7} height={17} rx={3} fill={skin} {...ink} strokeWidth={1.8} />
      <rect x={53} y={84} width={7} height={17} rx={3} fill={skin} {...ink} strokeWidth={1.8} />
      <Feet s={s} />
      <path d={`M${50 - bw + 3} 82 L${50 + bw - 3} 82 L${50 + bw - 4} 91 L51.5 91 L50 87 L48.5 91 L${50 - bw + 4} 91 Z`} fill="#6A4A86" {...ink} strokeWidth={1.8} />

      {/* arms */}
      <ellipse cx={50 - bw - 2} cy={74} rx={4.6} ry={9.5} fill={skin} transform={`rotate(12 ${50 - bw - 2} 74)`} {...ink} strokeWidth={1.8} />
      <ellipse cx={50 + bw + 2} cy={74} rx={4.6} ry={9.5} fill={skin} transform={`rotate(-12 ${50 + bw + 2} 74)`} {...ink} strokeWidth={1.8} />

      {/* body */}
      <path d={`M${50 - bw} 68 Q${50 - bw} 60 50 59 Q${50 + bw} 60 ${50 + bw} 68 L${50 + bw - 1} 85 Q50 88 ${50 - bw + 1} 85 Z`} fill={shirt} {...ink} />
      {s.shirt === 'white' ? (
        <path d={`M${50 - bw + 3} 61 Q${50 - bw + 7} 68 ${50 - bw + 2} 72 M${50 + bw - 3} 61 Q${50 + bw - 7} 68 ${50 + bw - 2} 72`} fill="none" stroke={INK} strokeWidth={1.4} opacity={0.6} />
      ) : (
        <path d={`M${50 - bw} 66 l-5 6 M${50 + bw} 66 l5 6`} stroke={INK} strokeWidth={1.6} opacity={0.5} />
      )}
      <Extra s={s} bw={bw} />

      {/* head */}
      <circle cx={50 - headR + 1} cy={45} r={4.5} fill={skin} {...ink} strokeWidth={1.8} />
      <circle cx={50 + headR - 1} cy={45} r={4.5} fill={skin} {...ink} strokeWidth={1.8} />
      <circle cx={50} cy={42} r={headR} fill={skin} {...ink} />
      {s.hat !== 'bucket' ? <Hair s={s} /> : null}
      <Hat s={s} />

      {s.look.blush && (
        <g opacity={0.55}>
          <ellipse cx={36.5} cy={51} rx={4} ry={2.4} fill="#FF8D7E" />
          <ellipse cx={63.5} cy={51} rx={4} ry={2.4} fill="#FF8D7E" />
        </g>
      )}
      <Eyes s={s} />
      <path d="M48.6 49.5 q1.4 1.4 2.8 0" fill="none" stroke={INK} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
      {s.look.extra === 'moustache' && (
        <path d="M42 53 Q46 48.5 50 51.5 Q54 48.5 58 53 Q54 54.5 50 52.8 Q46 54.5 42 53 Z" fill={s.look.hairColor === '#E7E2DA' ? '#B8B2A8' : s.look.hairColor} {...ink} strokeWidth={1.4} />
      )}
      {s.look.extra !== 'moustache' && <Mouth s={s} />}

      {s.glasses && (
        <g>
          <circle cx={41} cy={44} r={6.6} fill="#BFE3FF" fillOpacity={0.35} stroke={INK} strokeWidth={2.1} />
          <circle cx={59} cy={44} r={6.6} fill="#BFE3FF" fillOpacity={0.35} stroke={INK} strokeWidth={2.1} />
          <path d="M47.6 44 Q50 42.4 52.4 44 M34.4 43 L28 41 M65.6 43 L72 41" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
          <path d="M37.5 41 l2.5 -1.6" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      )}
    </svg>
  )
})
