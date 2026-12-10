import { cmp, type Token } from '../sql/engine'

export interface Clue {
  id: number
  witness: string
  emoji: string
  text: string
  /** the "obvious" translation, used by the attract-mode autoplay */
  hint: Token[]
  tag: string
}

export const CASE = {
  number: '042',
  title: 'The Last Kaya Toast',
  place: 'Kopi Corner Hawker Centre',
  time: '7:42 pm',
}

export const CLUES: Clue[] = [
  {
    id: 1,
    witness: 'Satay Auntie',
    emoji: '🩴',
    text: 'I heard slippers slapping — pak pak pak — running past my grill!',
    hint: cmp('slippers', '=', true),
    tag: 'slippers',
  },
  {
    id: 2,
    witness: 'Laksa Boy',
    emoji: '👒',
    text: 'A bucket hat bobbed past the queue with something toasty.',
    hint: cmp('hat', '=', 'bucket'),
    tag: 'hat',
  },
  {
    id: 3,
    witness: 'Drinks Uncle',
    emoji: '🥤',
    text: 'Wasn’t one of mine lah. The thief was NOT at the drinks stall.',
    hint: cmp('stall', '<>', 'drinks'),
    tag: 'stall',
  },
  {
    id: 4,
    witness: 'CCTV (blurry)',
    emoji: '📹',
    text: 'No glint of glasses on the footage. Thief had no specs.',
    hint: cmp('glasses', '=', false),
    tag: 'glasses',
  },
]

export const CLUE_INTERVAL_MS = 7000
