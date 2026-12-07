export const TRACK_LEN = 40
export const GOAL_LEN = 4
export const PAWN_COUNT = 4
/** Cat, bear, dog, rabbit. Starts are 10 spaces apart, in move order. */
export const STARTS = [0, 10, 20, 30] as const
export const COLOR_IDS = ['cat', 'bear', 'dog', 'rabbit'] as const
export type ColorId = (typeof COLOR_IDS)[number]

export type Zone = 'yard' | 'track' | 'goal'

export interface Pawn {
  player: number
  index: number
  zone: Zone
  pos: number
}

export type SpaceRef =
  | { zone: 'yard'; player: number; pos: number }
  | { zone: 'track'; pos: number }
  | { zone: 'goal'; player: number; pos: number }

export interface Move {
  player: number
  kind: 'enter' | 'move'
  pawn: number
  from: SpaceRef
  to: SpaceRef
  capture: { player: number; index: number } | null
  /** Includes the origin, then each step, for animation. */
  path: SpaceRef[]
}

export interface Seat {
  color: number
  name: string
  kind: 'human' | 'cpu'
}

export interface Note {
  k: string
  who?: number
  other?: number
  n?: number
  attempt?: number
  max?: number
}

const NAME_LIMIT = 16
/** Control characters, bidi overrides, and zero-width marks that can spoof a label. */
const UNSAFE_NAME = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g

export function sanitizeName(name: unknown): string {
  if (typeof name !== 'string') return ''
  const cleaned = name.replace(UNSAFE_NAME, '').trim()
  return Array.from(cleaned).slice(0, NAME_LIMIT).join('')
}

export function pawnKey(player: number, index: number): string {
  return `${player}-${index}`
}

export function moveKey(move: Move): string {
  const toP = move.to.zone === 'track' ? '' : move.to.player
  return `${move.kind}:${move.player}:${move.pawn}:${move.to.zone}:${toP}:${move.to.pos}`
}

export function spaceId(space: SpaceRef): string {
  if (space.zone === 'track') return `t-${space.pos}`
  if (space.zone === 'goal') return `g-${space.player}-${space.pos}`
  return `y-${space.player}-${space.pos}`
}
