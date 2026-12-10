// Win share card: draws a 1080×1080 PNG on a canvas (brand colours, the thief's mugshot taken from the
// on-screen SVG) and hands it to the Web Share API. Falls back to sharing text, then to copying it.

const C = {
  bg: '#fff1d0',
  bg2: '#ffe7b3',
  paper: '#fffaee',
  ink: '#2b1a12',
  ink2: '#6e4b36',
  pandan: '#23b26d',
  pandanD: '#11804a',
  pandanL: '#c9f0d8',
  yolk: '#ffc23d',
  null: '#8b7cf6',
  nullD: '#5b4bd1',
  nullL: '#e7e2ff',
}
const DISPLAY = "'Lilita One', 'Arial Rounded MT Bold', system-ui, sans-serif"
const BODY = "'Nunito Variable', 'Nunito', system-ui, sans-serif"

export interface WinCard {
  player: string
  thief: string
  queries: number
  time: string
  rank: string
  fixed: boolean
  /** live <svg> elements to paint into the mugshot frame, back to front */
  art: SVGSVGElement[]
}

export const shareUrl = () => `${location.origin}${location.pathname}`

export function shareText(w: Pick<WinCard, 'thief' | 'queries' | 'time' | 'fixed'>) {
  const q = `${w.queries} quer${w.queries === 1 ? 'y' : 'ies'}`
  const twist = w.fixed ? ' NULL nearly fooled me 👻' : ' NULL never fooled me 🧠'
  return `🕵️ I caught ${w.thief} in ${q} (${w.time}) on Kaya Caper, the hawker whodunit you solve with SQL.${twist} Can you beat me?`
}

function svgImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  const vb = svg.viewBox.baseVal
  if (vb && vb.width) {
    clone.setAttribute('width', String(vb.width))
    clone.setAttribute('height', String(vb.height))
  }
  const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })
}

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

/** a chunky card with the brand's offset ink shadow */
function card(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  rr(g, x, y + 8, w, h, r)
  g.fillStyle = C.ink
  g.fill()
  rr(g, x, y, w, h, r)
  g.fillStyle = fill
  g.fill()
  g.lineWidth = 6
  g.strokeStyle = C.ink
  g.stroke()
}

function fit(g: CanvasRenderingContext2D, text: string, font: (px: number) => string, max: number, start: number) {
  let px = start
  g.font = font(px)
  while (g.measureText(text).width > max && px > 20) g.font = font((px -= 2))
  return px
}

export async function drawWinCard(w: WinCard): Promise<Blob | null> {
  await document.fonts?.ready
  const S = 1080
  const cv = document.createElement('canvas')
  cv.width = cv.height = S
  const g = cv.getContext('2d')
  if (!g) return null

  // dotted cream background, like the app
  g.fillStyle = C.bg
  g.fillRect(0, 0, S, S)
  g.fillStyle = 'rgba(43,26,18,0.09)'
  for (let y = 18; y < S; y += 36) for (let x = 18; x < S; x += 36) g.fillRect(x, y, 3, 3)

  // header strip
  g.fillStyle = C.ink
  g.fillRect(0, 0, S, 92)
  g.fillStyle = C.yolk
  g.font = `48px ${DISPLAY}`
  g.textBaseline = 'middle'
  g.fillText('KAYA CAPER', 48, 50)
  g.fillStyle = '#fff'
  g.font = `900 26px ${BODY}`
  g.textAlign = 'right'
  g.fillText('CASE #042 · THE LAST KAYA TOAST', S - 48, 50)
  g.textAlign = 'left'

  // mugshot frame
  const fw = 400
  const fh = 448 + 56
  const fx = (S - fw) / 2
  const fy = 150
  g.save()
  g.translate(S / 2, fy + fh / 2)
  g.rotate((-2 * Math.PI) / 180)
  g.translate(-S / 2, -(fy + fh / 2))
  card(g, fx, fy, fw, fh, 28, '#fff')
  g.save()
  rr(g, fx + 3, fy + 3, fw - 6, fh - 6, 25)
  g.clip()
  g.fillStyle = C.ink
  g.fillRect(fx, fy, fw, 56)
  g.fillStyle = C.yolk
  g.font = `800 24px 'JetBrains Mono Variable', ui-monospace, monospace`
  g.textAlign = 'center'
  g.fillText(`HPD · #042 · ${w.thief.toUpperCase()}`, S / 2, fy + 30)
  g.textAlign = 'left'
  try {
    const imgs = await Promise.all(w.art.map(svgImage))
    const [face, ...over] = imgs
    if (face) g.drawImage(face, fx, fy + 56, fw, fw * (face.height / face.width || 1.12))
    // handcuffs sit across the bottom of the mugshot, like on screen
    for (const im of over) {
      const cw = fw * 0.88
      const ch = cw * (im.height / im.width || 0.45)
      g.save()
      g.translate(S / 2, fy + fh - ch / 2 - fh * 0.1)
      g.rotate((-10 * Math.PI) / 180)
      g.drawImage(im, -cw / 2, -ch / 2, cw, ch)
      g.restore()
    }
  } catch {
    /* art failed to rasterise: the card still works without it */
  }
  g.restore()
  g.restore()

  // CASE CLOSED stamp
  g.save()
  g.translate(S / 2 + 250, 250)
  g.rotate((-12 * Math.PI) / 180)
  g.font = `64px ${DISPLAY}`
  const sw = g.measureText('CASE CLOSED!').width + 48
  rr(g, -sw / 2, -50, sw, 100, 18)
  g.fillStyle = 'rgba(255,250,238,0.94)'
  g.fill()
  g.lineWidth = 9
  g.strokeStyle = C.pandanD
  g.stroke()
  g.fillStyle = C.pandanD
  g.textAlign = 'center'
  g.fillText('CASE CLOSED!', 0, 4)
  g.restore()

  // headline
  g.fillStyle = C.ink
  g.textAlign = 'center'
  const line1 = `I caught ${w.thief}`
  const line2 = `in ${w.queries} quer${w.queries === 1 ? 'y' : 'ies'}!`
  fit(g, line1, (px) => `${px}px ${DISPLAY}`, S - 120, 92)
  g.fillText(line1, S / 2, 740)
  g.fillStyle = C.pandanD
  fit(g, line2, (px) => `${px}px ${DISPLAY}`, S - 120, 92)
  g.fillText(line2, S / 2, 832)

  // stat pills
  const pills: [string, string, string][] = [
    [`⏱ ${w.time}`, C.paper, C.ink],
    [`🏆 room ${w.rank}`, C.yolk, C.ink],
    [w.fixed ? '👻 NULL-bitten, fixed' : '🧠 NULL-proof', w.fixed ? C.nullL : C.pandanL, w.fixed ? C.nullD : C.pandanD],
  ]
  g.font = `900 30px ${BODY}`
  const widths = pills.map(([t]) => g.measureText(t).width + 48)
  const gap = 18
  let px = (S - widths.reduce((a, b) => a + b, 0) - gap * (pills.length - 1)) / 2
  pills.forEach(([t, bg, fg], i) => {
    card(g, px, 892, widths[i], 64, 32, bg)
    g.fillStyle = fg
    g.fillText(t, px + widths[i] / 2, 926)
    px += widths[i] + gap
  })

  // footer
  g.fillStyle = C.ink2
  g.font = `800 26px ${BODY}`
  g.fillText(`${w.player} · a hawker whodunit you solve with SQL`, S / 2, 1028)

  return new Promise((res) => cv.toBlob((b) => res(b), 'image/png'))
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed'

export async function shareWin(text: string, png: Blob | null): Promise<ShareOutcome> {
  const url = shareUrl()
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.share) {
    const file = png ? new File([png], 'kaya-caper-case-closed.png', { type: 'image/png' }) : null
    const withFile: ShareData = file ? { files: [file], text: `${text} ${url}`, title: 'Kaya Caper' } : {}
    const plain: ShareData = { text, url, title: 'Kaya Caper' }
    try {
      await nav.share(file && nav.canShare?.(withFile) ? withFile : plain)
      return 'shared'
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled'
      // fall through to the clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`)
    return 'copied'
  } catch {
    return 'failed'
  }
}

