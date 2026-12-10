// 64 hawker suspects, generated from a fixed seed so every player sees the same case.
// Queryable columns are visible on each card (hat, glasses, slippers, shirt, stall sign),
// so players can check a query against the faces.

export type Hat = 'cap' | 'bucket' | 'chef' | 'beanie' | 'none'
export type Stall = 'drinks' | 'satay' | 'laksa' | 'chicken_rice' | 'toast'
export type Shirt = 'red' | 'blue' | 'green' | 'yellow' | 'white'

export type HairStyle = 'bald' | 'bowl' | 'bun' | 'spiky' | 'perm' | 'part' | 'pony'
export type Eyes = 'dot' | 'happy' | 'sleepy' | 'wide'
export type Mouth = 'smile' | 'o' | 'grin' | 'flat' | 'tongue'
export type Extra = 'towel' | 'kopi' | 'tissue' | 'moustache' | 'none'

export interface Look {
  skin: string
  hair: HairStyle
  hairColor: string
  hatColor: string
  eyes: Eyes
  mouth: Mouth
  extra: Extra
  blush: boolean
  chubby: boolean
  slipperColor: string
}

export interface Suspect {
  id: number
  name: string
  hat: Hat
  slippers: boolean
  glasses: boolean
  stall: Stall | null
  shirt: Shirt
  look: Look
}

export const STALLS: Stall[] = ['drinks', 'satay', 'laksa', 'chicken_rice', 'toast']
export const HATS: Hat[] = ['cap', 'bucket', 'chef', 'beanie', 'none']
export const SHIRTS: Shirt[] = ['red', 'blue', 'green', 'yellow', 'white']

export const STALL_META: Record<Stall, { label: string; tint: string; sign: string }> = {
  drinks: { label: 'Drinks', tint: '#CFE8FF', sign: '#3D8BEA' },
  satay: { label: 'Satay', tint: '#FFDDBD', sign: '#E8792B' },
  laksa: { label: 'Laksa', tint: '#FFD0C8', sign: '#D9473A' },
  chicken_rice: { label: 'Chicken rice', tint: '#FFF0B0', sign: '#D6A40F' },
  toast: { label: 'Toast', tint: '#D2F3DE', sign: '#1F9E5E' },
}

export const SHIRT_FILL: Record<Shirt, string> = {
  red: '#F0604D',
  blue: '#4B8FE8',
  green: '#3DBB78',
  yellow: '#FFCB45',
  white: '#FBF7EE',
}

const SKINS = ['#FCDDBF', '#F3C597', '#E5AA7C', '#C98A5B', '#93603F']
const HAIR_COLORS = ['#2A1D17', '#4A2E22', '#8E8A86', '#E7E2DA', '#7B3A26']
const HAT_COLORS = ['#F0604D', '#4B8FE8', '#23B26D', '#FFB938', '#8B7CF6', '#E8792B', '#2B1A12']
const SLIPPER_COLORS = ['#3D8BEA', '#F0604D', '#23B26D', '#FFB938']

const SURNAMES = ['Lim', 'Tan', 'Ong', 'Goh', 'Lee', 'Ng', 'Koh', 'Teo', 'Chua', 'Low', 'Yeo', 'Sim', 'Foo', 'Ho', 'Pang', 'Quek']
const TITLES = ['Uncle', 'Auntie', 'Ah', 'Mdm', 'Boy', 'Kak', 'Mr', 'Ah Ma']
const GIVEN_M = ['Seng', 'Kow', 'Raju', 'Boon', 'Hock', 'Kumar', 'Peng', 'Didi', 'Jojo', 'Beng', 'Leong', 'Ravi']
const GIVEN_F = ['Siti', 'Yati', 'Nora', 'Mei', 'Ling', 'Bee', 'Lan']

export const THIEF_NAME = 'Ah Huat'

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeSuspects(seed = 4242): { suspects: Suspect[]; thiefId: number } {
  const rnd = mulberry32(seed)
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)]
  const shuffle = <T,>(arr: T[]) => {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  // Seat the eight "slippers + bucket hat" suspects so they're spread around the grid.
  const order = shuffle(Array.from({ length: 64 }, (_, i) => i))
  const group = order.slice(0, 8)
  const slipperOthers = new Set(order.slice(8, 34))
  const thiefId = group[0]

  type Core = Pick<Suspect, 'hat' | 'slippers' | 'glasses' | 'stall'>
  const core = new Map<number, Core>()
  // The case: slippers = true → 34, hat = 'bucket' → 8, stall <> 'drinks' → 4 (thief silently dropped), glasses = false → 0.
  core.set(group[0], { hat: 'bucket', slippers: true, glasses: false, stall: null })
  core.set(group[1], { hat: 'bucket', slippers: true, glasses: false, stall: 'drinks' })
  core.set(group[2], { hat: 'bucket', slippers: true, glasses: false, stall: 'drinks' })
  core.set(group[3], { hat: 'bucket', slippers: true, glasses: true, stall: 'drinks' })
  core.set(group[4], { hat: 'bucket', slippers: true, glasses: true, stall: 'satay' })
  core.set(group[5], { hat: 'bucket', slippers: true, glasses: true, stall: 'laksa' })
  core.set(group[6], { hat: 'bucket', slippers: true, glasses: true, stall: 'chicken_rice' })
  core.set(group[7], { hat: 'bucket', slippers: true, glasses: true, stall: 'toast' })

  // Three red-herring NULL stalls elsewhere, so NULL isn't unique to the thief.
  const nullStalls = new Set(order.slice(34, 37).concat(order.slice(20, 21)))

  const usedNames = new Set<string>([THIEF_NAME])
  const usedLooks = new Set<string>()
  const suspects: Suspect[] = []

  for (let id = 0; id < 64; id++) {
    let c = core.get(id)
    if (!c) {
      const slippers = slipperOthers.has(id)
      const hat: Hat = slippers ? pick(['cap', 'chef', 'beanie', 'none'] as const) : pick(HATS)
      c = {
        hat,
        slippers,
        glasses: rnd() < 0.35,
        stall: nullStalls.has(id) ? null : pick(STALLS),
      }
    }

    let name = THIEF_NAME
    if (id !== thiefId) {
      do {
        const t = pick(TITLES)
        name = t === 'Kak' ? `Kak ${pick(GIVEN_F)}` : t === 'Ah' || t === 'Boy' ? `${t} ${pick(GIVEN_M)}` : `${t} ${pick(SURNAMES)}`
      } while (usedNames.has(name))
      usedNames.add(name)
    }

    let look: Look
    let sig: string
    const shirt = pick(SHIRTS)
    do {
      const isAuntie = name.startsWith('Auntie') || name.startsWith('Mdm') || name.startsWith('Ah Ma') || name.startsWith('Kak')
      look = {
        skin: pick(SKINS),
        hair: isAuntie ? pick(['bun', 'perm', 'pony', 'bowl'] as const) : pick(['bald', 'bowl', 'spiky', 'part', 'perm'] as const),
        hairColor: name.startsWith('Ah Ma') || name.startsWith('Uncle') ? pick(HAIR_COLORS.slice(1)) : pick(HAIR_COLORS),
        hatColor: pick(HAT_COLORS),
        eyes: pick(['dot', 'happy', 'sleepy', 'wide'] as const),
        mouth: pick(['smile', 'o', 'grin', 'flat', 'tongue'] as const),
        extra: pick(['towel', 'kopi', 'tissue', 'moustache', 'none', 'none'] as const),
        blush: rnd() < 0.6,
        chubby: rnd() < 0.45,
        slipperColor: pick(SLIPPER_COLORS),
      }
      if (look.extra === 'moustache' && isAuntie) look.extra = 'kopi'
      sig = [c.hat, c.glasses, c.slippers, shirt, look.skin, look.hair, look.hairColor, look.eyes, look.mouth, look.extra].join('|')
    } while (usedLooks.has(sig))
    usedLooks.add(sig)

    suspects.push({ id, name, shirt, ...c, look })
  }

  // Thief gets a sly little grin; still fair: nothing on the card says "thief".
  suspects[thiefId].look = { ...suspects[thiefId].look, mouth: 'grin', eyes: 'happy', extra: 'none' }

  return { suspects, thiefId }
}

export const { suspects: SUSPECTS, thiefId: THIEF_ID } = makeSuspects()
