import type { Pawn } from './game/types'

export type TutInteraction = 'next' | 'roll' | 'move' | 'sequence'

export interface TutStep {
  id: string
  title: string
  body: string
  highlights: string[]
  interaction: TutInteraction
  die: number | null
  sequence?: number[]
  forbid?: string[]
  setup: () => Pawn[]
}

function pawn(player: number, index: number, zone: Pawn['zone'], pos: number): Pawn {
  return { player, index, zone, pos }
}

function waiting(player: number): Pawn[] {
  return [0, 1, 2, 3].map((index) => pawn(player, index, 'yard', index))
}

function base(): Pawn[] {
  return [...waiting(0), ...waiting(1)]
}

function place(pawns: Pawn[], player: number, index: number, zone: Pawn['zone'], pos: number): Pawn[] {
  return pawns.map((p) => (p.player === player && p.index === index ? { ...p, zone, pos } : p))
}

export const TUTORIAL_STEPS: TutStep[] = [
  {
    id: 'goal',
    title: 'tut1Title',
    body: 'tut1Body',
    highlights: ['goal-cat', 'yard-cat'],
    interaction: 'next',
    die: null,
    setup: base,
  },
  {
    id: 'board',
    title: 'tut2Title',
    body: 'tut2Body',
    highlights: ['track', 'start-cat', 'yard-cat'],
    interaction: 'next',
    die: null,
    setup: base,
  },
  {
    id: 'roll',
    title: 'tut3Title',
    body: 'tut3Body',
    highlights: ['die'],
    interaction: 'roll',
    die: 6,
    setup: base,
  },
  {
    id: 'enter',
    title: 'tut4Title',
    body: 'tut4Body',
    highlights: ['yard-cat', 'start-cat'],
    interaction: 'move',
    die: 6,
    setup: base,
  },
  {
    id: 'again',
    title: 'tut5Title',
    body: 'tut5Body',
    highlights: ['die', 'start-cat'],
    interaction: 'roll',
    die: 4,
    setup: () => place(base(), 0, 0, 'track', 0),
  },
  {
    id: 'move',
    title: 'tut6Title',
    body: 'tut6Body',
    highlights: ['track'],
    interaction: 'move',
    die: 4,
    setup: () => place(base(), 0, 0, 'track', 0),
  },
  {
    id: 'capture',
    title: 'tut7Title',
    body: 'tut7Body',
    highlights: ['t-9'],
    interaction: 'move',
    die: 5,
    setup: () => place(place(base(), 0, 0, 'track', 4), 1, 0, 'track', 9),
  },
  {
    id: 'own',
    title: 'tut8Title',
    body: 'tut8Body',
    highlights: ['t-0', 't-3'],
    interaction: 'move',
    die: 3,
    forbid: ['t-3'],
    setup: () => place(place(base(), 0, 0, 'track', 0), 0, 1, 'track', 3),
  },
  {
    id: 'home',
    title: 'tut9Title',
    body: 'tut9Body',
    highlights: ['goal-cat'],
    interaction: 'move',
    die: 2,
    setup: () => place(base(), 0, 0, 'track', 39),
  },
  {
    id: 'nojump',
    title: 'tut10Title',
    body: 'tut10Body',
    highlights: ['goal-cat'],
    interaction: 'move',
    die: 1,
    setup: () => place(place(base(), 0, 0, 'track', 39), 0, 1, 'goal', 0),
  },
  {
    id: 'tries',
    title: 'tut11Title',
    body: 'tut11Body',
    highlights: ['die', 'yard-cat'],
    interaction: 'sequence',
    die: null,
    sequence: [3, 5, 6],
    setup: base,
  },
  {
    id: 'different',
    title: 'tut12Title',
    body: 'tut12Body',
    highlights: ['start-cat', 'goal-cat', 'track'],
    interaction: 'next',
    die: null,
    setup: () => place(base(), 0, 0, 'track', 8),
  },
  {
    id: 'ready',
    title: 'tut13Title',
    body: 'tut13Body',
    highlights: [],
    interaction: 'next',
    die: null,
    setup: base,
  },
]
