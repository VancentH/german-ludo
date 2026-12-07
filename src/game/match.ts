import { applyMove, hasWon, legalMoves, needsThreeTries } from './rules'
import { moveKey, sanitizeName, type Move, type Note, type Pawn, type Seat, type SpaceRef } from './types'

export type Phase = 'roll' | 'rolling' | 'retry' | 'move' | 'stuck' | 'animating' | 'over'

export interface Anim {
  moverKey: string
  path: SpaceRef[]
  capture: { key: string; from: SpaceRef; to: SpaceRef } | null
}

export interface MatchState {
  seats: Seat[]
  pawns: Pawn[]
  turn: number
  phase: Phase
  die: number | null
  attempt: number
  maxAttempts: number
  legal: Move[]
  pendingWin: boolean
  winner: number | null
  message: Note
  log: Note[]
}

export type Action =
  | { type: 'requestRoll' }
  | { type: 'revealDie'; value: number }
  | { type: 'retry' }
  | { type: 'pass' }
  | { type: 'choose'; move: Move }
  | { type: 'animDone' }

function colorAt(state: MatchState, turn = state.turn): number {
  return state.seats[turn].color
}

function pushLog(log: Note[], note: Note): Note[] {
  return [note, ...log].slice(0, 14)
}

function begin(state: MatchState, turn: number, message: Note): MatchState {
  return {
    ...state,
    turn,
    phase: 'roll',
    die: null,
    attempt: 1,
    maxAttempts: 1,
    legal: [],
    pendingWin: false,
    message,
  }
}

function noteFor(move: Move, die: number): Note {
  if (move.capture) return { k: 'logCapture', who: move.player, other: move.capture.player, n: die }
  if (move.kind === 'enter') return { k: 'logEnter', who: move.player, n: die }
  if (move.to.zone === 'goal') return { k: 'logGoal', who: move.player, n: die }
  return { k: 'logMove', who: move.player, n: die }
}

export function buildAnim(move: Move, before: readonly Pawn[]): Anim {
  let capture: Anim['capture'] = null
  if (move.capture) {
    const pawn = before.find((p) => p.player === move.capture!.player && p.index === move.capture!.index)
    if (pawn) {
      const from: SpaceRef =
        pawn.zone === 'track'
          ? { zone: 'track', pos: pawn.pos }
          : pawn.zone === 'goal'
            ? { zone: 'goal', player: pawn.player, pos: pawn.pos }
            : { zone: 'yard', player: pawn.player, pos: pawn.pos }
      const after = applyMove(before, move)
      const landed = after.find((p) => p.player === move.capture!.player && p.index === move.capture!.index)
      capture = {
        key: `${move.capture.player}-${move.capture.index}`,
        from,
        to: { zone: 'yard', player: move.capture.player, pos: landed?.pos ?? 0 },
      }
    }
  }
  return { moverKey: `${move.player}-${move.pawn}`, path: move.path, capture }
}

function normalizeSeats(seats: readonly Seat[]): Seat[] {
  if (!Array.isArray(seats) || seats.length < 2 || seats.length > 4) throw new Error('Invalid seats')
  const seen = new Set<number>()
  return seats.map((seat) => {
    const color = seat?.color
    const kind = seat?.kind
    if (color !== 0 && color !== 1 && color !== 2 && color !== 3) throw new Error('Invalid seats')
    if (seen.has(color)) throw new Error('Invalid seats')
    seen.add(color)
    if (kind !== 'human' && kind !== 'cpu') throw new Error('Invalid seats')
    return { color, kind, name: sanitizeName(seat.name) }
  })
}

function isDie(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6
}

function isMoveShape(move: unknown): move is Move {
  if (!move || typeof move !== 'object') return false
  const candidate = move as Partial<Move>
  if (candidate.kind !== 'enter' && candidate.kind !== 'move') return false
  if (typeof candidate.player !== 'number' || !Number.isInteger(candidate.player)) return false
  if (typeof candidate.pawn !== 'number' || !Number.isInteger(candidate.pawn)) return false
  const to = candidate.to
  if (!to || typeof to.pos !== 'number' || !Number.isInteger(to.pos)) return false
  if (to.zone === 'track') return true
  if (to.zone !== 'goal' && to.zone !== 'yard') return false
  return typeof to.player === 'number' && Number.isInteger(to.player)
}

export function createMatch(seats: readonly Seat[]): MatchState {
  const cleaned = normalizeSeats(seats)
  const pawns: Pawn[] = []
  for (const seat of cleaned) {
    for (let i = 0; i < 4; i++) pawns.push({ player: seat.color, index: i, zone: 'yard', pos: i })
  }
  return {
    seats: cleaned,
    pawns,
    turn: 0,
    phase: 'roll',
    die: null,
    attempt: 1,
    maxAttempts: 1,
    legal: [],
    pendingWin: false,
    winner: null,
    message: { k: 'yourTurn', who: cleaned[0].color },
    log: [],
  }
}

export function reduce(state: MatchState, action: Action): MatchState {
  switch (action.type) {
    case 'requestRoll': {
      if (state.phase !== 'roll') return state
      const maxAttempts = needsThreeTries(state.pawns, colorAt(state)) ? 3 : 1
      return {
        ...state,
        phase: 'rolling',
        die: null,
        attempt: 1,
        maxAttempts,
        legal: [],
        message: { k: 'rolling', who: colorAt(state), attempt: 1, max: maxAttempts },
      }
    }
    case 'revealDie': {
      if (state.phase !== 'rolling' || !isDie(action.value)) return state
      const value = action.value
      const player = colorAt(state)
      if (value !== 6 && state.attempt < state.maxAttempts) {
        return {
          ...state,
          die: value,
          phase: 'retry',
          message: { k: 'notSix', who: player, n: value, attempt: state.attempt, max: state.maxAttempts },
        }
      }
      const legal = legalMoves(state.pawns, player, value)
      if (!legal.length) {
        const note = { k: value === 6 ? 'sixUnused' : 'noMove', who: player, n: value }
        return {
          ...state,
          die: value,
          phase: 'stuck',
          legal: [],
          message: note,
          log: pushLog(state.log, note),
        }
      }
      return {
        ...state,
        die: value,
        phase: 'move',
        legal,
        message: { k: 'rolled', who: player, n: value },
      }
    }
    case 'retry': {
      if (state.phase !== 'retry') return state
      const attempt = state.attempt + 1
      return {
        ...state,
        phase: 'rolling',
        attempt,
        die: null,
        message: { k: 'rolling', who: colorAt(state), attempt, max: state.maxAttempts },
      }
    }
    case 'pass': {
      if (state.phase !== 'stuck') return state
      const turn = (state.turn + 1) % state.seats.length
      return begin(state, turn, { k: 'yourTurn', who: colorAt(state, turn) })
    }
    case 'choose': {
      if (state.phase !== 'move' || !isDie(state.die) || !isMoveShape(action.move)) return state
      const player = colorAt(state)
      // Rebuild the move from the board. The action is only an identifier.
      const chosen = legalMoves(state.pawns, player, state.die).find((m) => moveKey(m) === moveKey(action.move))
      if (!chosen) return state
      const pawns = applyMove(state.pawns, chosen)
      const note = noteFor(chosen, state.die)
      return {
        ...state,
        pawns,
        legal: [],
        phase: 'animating',
        pendingWin: hasWon(pawns, player),
        message: note,
        log: pushLog(state.log, note),
      }
    }
    case 'animDone': {
      if (state.phase !== 'animating') return state
      if (state.pendingWin) {
        const who = colorAt(state)
        return { ...state, phase: 'over', pendingWin: false, winner: who, message: { k: 'won', who } }
      }
      if (state.die === 6) return begin(state, state.turn, { k: 'extraRoll', who: colorAt(state) })
      const turn = (state.turn + 1) % state.seats.length
      return begin(state, turn, { k: 'yourTurn', who: colorAt(state, turn) })
    }
    default:
      return state
  }
}
