import type { SpaceRef } from './types'

export interface Point {
  x: number
  y: number
}

/** 11×11 paper board. Cell centers only; rules still use track and goal indexes. */
const CELLS = 11
const PAD = 20
const GAP = 6
const SIZE = 560
const CELL = (SIZE - PAD * 2 - GAP * (CELLS - 1)) / CELLS

export function cellCenter(row: number, col: number): Point {
  return {
    x: +(PAD + col * (CELL + GAP) + CELL / 2).toFixed(2),
    y: +(PAD + row * (CELL + GAP) + CELL / 2).toFixed(2),
  }
}

/** Clockwise from the top (cat) start. Same indexes as the rules engine. */
const TRACK_CELLS: [number, number][] = [
  [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [4, 7], [4, 8], [4, 9], [4, 10], [5, 10],
  [6, 10], [6, 9], [6, 8], [6, 7], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [10, 5],
  [10, 4], [9, 4], [8, 4], [7, 4], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [5, 0],
  [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 5],
]

export const TRACK: Point[] = TRACK_CELLS.map(([row, col]) => cellCenter(row, col))

const GOAL_CELLS: [number, number][][] = [
  [[1, 5], [2, 5], [3, 5], [4, 5]],
  [[5, 9], [5, 8], [5, 7], [5, 6]],
  [[9, 5], [8, 5], [7, 5], [6, 5]],
  [[5, 1], [5, 2], [5, 3], [5, 4]],
]

export const GOALS: Point[][] = GOAL_CELLS.map((lane) => lane.map(([row, col]) => cellCenter(row, col)))

const YARD_CELLS: [number, number][][] = [
  [[1, 8], [1, 9], [2, 8], [2, 9]],
  [[8, 8], [8, 9], [9, 8], [9, 9]],
  [[8, 1], [8, 2], [9, 1], [9, 2]],
  [[1, 1], [1, 2], [2, 1], [2, 2]],
]

export const YARDS: Point[][] = YARD_CELLS.map((spots) => spots.map(([row, col]) => cellCenter(row, col)))

const LABEL_CELLS: [number, number, number][] = [
  [0, 7, 10],
  [10, 7, 10],
  [10, 0, 3],
  [0, 0, 3],
]

export function goalEntryTrack(player: number): number {
  return (player * 10 + 39) % 40
}

export function pointOf(space: SpaceRef): Point {
  if (space.zone === 'track') return TRACK[space.pos]
  if (space.zone === 'goal') return GOALS[space.player][space.pos]
  return YARDS[space.player][space.pos]
}

export function yardAnchor(player: number): Point {
  const [row, c0, c1] = LABEL_CELLS[player]
  const a = cellCenter(row, c0)
  const b = cellCenter(row, c1)
  return { x: +((a.x + b.x) / 2).toFixed(2), y: a.y }
}
