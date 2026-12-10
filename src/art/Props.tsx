const INK = '#2B1A12'

export function Handcuffs({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 100" className={className} aria-hidden>
      {[48, 152].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={56} r={30} fill="none" stroke={INK} strokeWidth={20} />
          <circle cx={cx} cy={56} r={30} fill="none" stroke="#B7C2CF" strokeWidth={11} />
          <path d={`M${cx - 22} 40 A26 26 0 0 1 ${cx + 4} 28`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
          <rect x={cx - 8} y={14} width={16} height={14} rx={4} fill="#B7C2CF" stroke={INK} strokeWidth={4} />
        </g>
      ))}
      {[84, 100, 116].map((x, i) => (
        <ellipse key={x} cx={x} cy={22} rx={9} ry={i === 1 ? 4.5 : 6} fill="none" stroke={INK} strokeWidth={8} />
      ))}
      {[84, 100, 116].map((x, i) => (
        <ellipse key={`h${x}`} cx={x} cy={22} rx={9} ry={i === 1 ? 4.5 : 6} fill="none" stroke="#B7C2CF" strokeWidth={3.5} />
      ))}
    </svg>
  )
}

export function KayaToast({ className, bite = false }: { className?: string; bite?: boolean }) {
  return (
    <svg viewBox="0 0 80 70" className={className} aria-hidden>
      <g stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
        {/* bottom slice */}
        <path d="M8 46 Q6 36 16 34 L64 34 Q74 36 72 46 L70 58 Q40 64 10 58 Z" fill="#E7A45A" />
        <path d="M14 46 L66 46 L65 54 Q40 58 15 54 Z" fill="#FFD9A0" strokeWidth={0} />
        {/* kaya (pandan) */}
        <path d="M6 34 Q40 40 74 34 Q76 40 70 40 Q66 46 60 40 Q50 46 44 40 Q36 47 28 40 Q20 46 14 40 Q4 42 6 34 Z" fill="#8DBA3A" />
        {/* butter */}
        <rect x={30} y={22} width={22} height={10} rx={2.5} fill="#FFE27A" />
        {/* top slice */}
        <path
          d={bite
            ? 'M10 24 Q4 8 22 8 Q28 2 40 4 Q52 2 58 8 Q68 6 70 14 Q62 14 62 20 Q70 22 70 24 Q40 30 10 24 Z'
            : 'M10 24 Q4 8 22 8 Q28 2 40 4 Q52 2 58 8 Q76 8 70 24 Q40 30 10 24 Z'}
          fill="#E7A45A"
        />
      </g>
      <path d="M20 14 Q30 9 40 10" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.6} fill="none" />
    </svg>
  )
}

export function Crumbs({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 140" className={className} aria-hidden>
      <ellipse cx={110} cy={92} rx={96} ry={34} fill="#fff" stroke={INK} strokeWidth={4} />
      <ellipse cx={110} cy={88} rx={70} ry={22} fill="none" stroke="#7EC4F0" strokeWidth={3} strokeDasharray="6 6" />
      {[[80, 86], [96, 96], [128, 82], [140, 98], [112, 90], [70, 98], [152, 88]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={i % 2 ? 6 : 4} height={i % 2 ? 4 : 5} rx={1} fill="#E7A45A" stroke={INK} strokeWidth={1.5} transform={`rotate(${i * 27} ${x} ${y})`} />
      ))}
      <path d="M100 84 q8 -6 14 2" stroke="#8DBA3A" strokeWidth={4} strokeLinecap="round" fill="none" />
      <g transform="translate(150 20) rotate(12)">
        <rect width={64} height={26} rx={4} fill="#FFC23D" stroke={INK} strokeWidth={3} />
        <text x={32} y={18} textAnchor="middle" fontFamily="Lilita One" fontSize={14} fill={INK}>LAST ONE</text>
      </g>
    </svg>
  )
}

/** Burst of cartoon smoke used when a suspect is eliminated. */
export function PoofCloud({ className, color = '#FFFDF6' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {[[50, 50, 22], [30, 44, 14], [70, 44, 14], [38, 66, 13], [64, 66, 13], [50, 30, 12]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={color} stroke={INK} strokeWidth={3} />
      ))}
      {[[50, 50, 18], [30, 44, 10], [70, 44, 10], [38, 66, 9], [64, 66, 9], [50, 30, 8]].map(([x, y, r], i) => (
        <circle key={`f${i}`} cx={x} cy={y} r={r} fill={color} />
      ))}
    </svg>
  )
}
