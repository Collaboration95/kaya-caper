// Mocked "room" data: leaderboard rows and a stream of other detectives' queries.

export interface Player {
  name: string
  queries: number
  ms: number
  nullBitten: boolean
}

export const DETECTIVE_TITLES = ['Inspector', 'Sergeant', 'Detective', 'Agent', 'Chief', 'Constable']
export const DETECTIVE_NAMES = [
  'Kaya Puff', 'Teh C Peng', 'Milo Dino', 'Chwee Kueh', 'Curry Puff', 'Ondeh Ondeh', 'Kopi O Kosong',
  'Roti Prata', 'Bandung', 'Char Siew', 'Tau Huay', 'Popiah', 'Ice Kachang', 'Otah', 'Ang Ku Kueh', 'Soya Bean',
]

export function randomDetective() {
  const t = DETECTIVE_TITLES[Math.floor(Math.random() * DETECTIVE_TITLES.length)]
  const n = DETECTIVE_NAMES[Math.floor(Math.random() * DETECTIVE_NAMES.length)]
  return `${t} ${n}`
}

export const LEADERBOARD: Player[] = [
  { name: 'Agent Tau Huay', queries: 4, ms: 41_200, nullBitten: false },
  { name: 'Chief Popiah', queries: 4, ms: 52_900, nullBitten: false },
  { name: 'Sergeant Otah', queries: 5, ms: 48_100, nullBitten: true },
  { name: 'Inspector Bandung', queries: 5, ms: 61_700, nullBitten: true },
  { name: 'Detective Char Siew', queries: 5, ms: 74_000, nullBitten: true },
  { name: 'Constable Ondeh', queries: 6, ms: 58_300, nullBitten: true },
  { name: 'Agent Ice Kachang', queries: 6, ms: 66_800, nullBitten: true },
  { name: 'Detective Roti Prata', queries: 7, ms: 59_000, nullBitten: true },
  { name: 'Inspector Soya Bean', queries: 7, ms: 88_400, nullBitten: true },
  { name: 'Chief Ang Ku Kueh', queries: 9, ms: 102_000, nullBitten: true },
  { name: 'Sergeant Chwee Kueh', queries: 11, ms: 131_500, nullBitten: true },
]

export interface FeedItem {
  id: number
  who: string
  sql: string
  rows: number
  mood?: 'null' | 'clown' | 'win' | 'zero'
}

const FEED_LINES: Omit<FeedItem, 'id' | 'who'>[] = [
  { sql: "slippers = true", rows: 34 },
  { sql: "hat = 'bucket'", rows: 8 },
  { sql: "stall <> 'drinks'", rows: 4, mood: 'null' },
  { sql: "hat = 'bucket' OR hat <> 'bucket'", rows: 64, mood: 'clown' },
  { sql: "glasses = false", rows: 0, mood: 'zero' },
  { sql: "stall = NULL", rows: 0, mood: 'zero' },
  { sql: "stall IS DISTINCT FROM 'drinks'", rows: 5 },
  { sql: "NOT glasses = true", rows: 1, mood: 'win' },
  { sql: "shirt = 'red' OR shirt = 'blue'", rows: 27 },
  { sql: "slippers = true AND hat = 'bucket'", rows: 8 },
  { sql: "stall IS NULL", rows: 1, mood: 'win' },
  { sql: "hat = 'chef'", rows: 0, mood: 'zero' },
  { sql: "NOT stall = 'drinks'", rows: 4, mood: 'null' },
]

let feedId = 1
export function nextFeedItem(): FeedItem {
  const line = FEED_LINES[Math.floor(Math.random() * FEED_LINES.length)]
  return { id: feedId++, who: LEADERBOARD[Math.floor(Math.random() * LEADERBOARD.length)].name, ...line }
}

export const fmtTime = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
