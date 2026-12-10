import { KayaToast } from '../art/Props'

export function Logo({ size = 64, small = false, stacked = true }: { size?: number; small?: boolean; stacked?: boolean }) {
  return (
    <div className={`logo${small ? ' small' : ''}`} aria-label="Kaya Caper">
      <span style={{ width: size * 1.05, flex: 'none', display: 'block', filter: `drop-shadow(0 ${small ? 3 : 5}px 0 var(--ink))` }}>
        <KayaToast className="wiggle" bite />
      </span>
      <div className="logo-word" style={{ fontSize: size, display: stacked ? 'block' : 'flex', gap: stacked ? 0 : '0.22em' }}>
        <span className="logo-stroke">KAYA</span>
        <span className="logo-stroke l2">CAPER</span>
      </div>
    </div>
  )
}
