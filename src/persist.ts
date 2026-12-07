import { hasWon, legalMoves } from './game/rules'
import { reduce, type MatchState, type Phase } from './game/match'
import { sanitizeName, type Note, type Pawn, type Seat, type Zone } from './game/types'

const MATCH_KEY = 'parcheesi.match.v1'
const PHASES: readonly Phase[] = ['roll', 'rolling', 'retry', 'move', 'stuck', 'animating', 'over']
const ZONES: readonly Zone[] = ['yard', 'track', 'goal']

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* private mode */
  }
}

function storageRemove(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    /* private mode */
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function intIn(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return undefined
  return value
}

function sanitizeNote(value: unknown): Note | null {
  if (!isRecord(value) || typeof value.k !== 'string' || value.k.length === 0 || value.k.length > 40) return null
  const note: Note = { k: value.k }
  const who = intIn(value.who, 0, 3)
  const other = intIn(value.other, 0, 3)
  const n = intIn(value.n, 0, 40)
  const attempt = intIn(value.attempt, 1, 3)
  const max = intIn(value.max, 1, 3)
  if (who !== undefined) note.who = who
  if (other !== undefined) note.other = other
  if (n !== undefined) note.n = n
  if (attempt !== undefined) note.attempt = attempt
  if (max !== undefined) note.max = max
  return note
}

function piecesMatch(seats: readonly Seat[], pawns: readonly Pawn[]): boolean {
  const ids = new Set(seats.flatMap((seat) => [0, 1, 2, 3].map((index) => `${seat.color}:${index}`)))
  const spaces = new Set<string>()
  for (const pawn of pawns) {
    const id = `${pawn.player}:${pawn.index}`
    if (!ids.delete(id)) return false
    const space = pawn.zone === 'track' ? `t:${pawn.pos}` : `${pawn.zone}:${pawn.player}:${pawn.pos}`
    if (spaces.has(space)) return false
    spaces.add(space)
  }
  return ids.size === 0
}

function winnerOf(seats: readonly Seat[], pawns: readonly Pawn[], claimed: number | null): number | null {
  if (claimed !== null && hasWon(pawns, claimed)) return claimed
  for (const seat of seats) {
    if (hasWon(pawns, seat.color)) return seat.color
  }
  return null
}

export function sanitizeMatch(data: unknown): MatchState | null {
  if (!isRecord(data) || !Array.isArray(data.seats) || data.seats.length < 2 || data.seats.length > 4) return null
  const seats: Seat[] = []
  const seen = new Set<number>()
  for (const item of data.seats) {
    if (!isRecord(item)) return null
    const { color, kind, name } = item
    if (typeof color !== 'number' || !Number.isInteger(color) || color < 0 || color > 3 || seen.has(color)) return null
    if (kind !== 'human' && kind !== 'cpu') return null
    if (typeof name !== 'string' || name.length > 16) return null
    seen.add(color)
    seats.push({ color, kind, name: sanitizeName(name) })
  }
  if (!Array.isArray(data.pawns) || data.pawns.length !== seats.length * 4) return null
  const pawns: Pawn[] = []
  for (const item of data.pawns) {
    if (!isRecord(item)) return null
    const { player, index, zone, pos } = item
    if (typeof player !== 'number' || !seen.has(player)) return null
    if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index > 3) return null
    if (typeof zone !== 'string' || !ZONES.includes(zone as Zone)) return null
    if (typeof pos !== 'number' || !Number.isInteger(pos) || pos < 0) return null
    if (zone === 'track' && pos > 39) return null
    if ((zone === 'goal' || zone === 'yard') && pos > 3) return null
    pawns.push({ player, index, zone: zone as Zone, pos })
  }
  if (!piecesMatch(seats, pawns)) return null
  if (typeof data.phase !== 'string' || !PHASES.includes(data.phase as Phase)) return null
  if (typeof data.turn !== 'number' || !Number.isInteger(data.turn) || data.turn < 0 || data.turn >= seats.length) return null
  let die: number | null = null
  if (data.die !== null && data.die !== undefined) {
    if (typeof data.die !== 'number' || !Number.isInteger(data.die) || data.die < 1 || data.die > 6) return null
    die = data.die
  }
  const maxAttempts = intIn(data.maxAttempts, 1, 3) ?? 1
  const attempt = Math.min(intIn(data.attempt, 1, 3) ?? 1, maxAttempts)
  let phase = data.phase as Phase
  const claimed = intIn(data.winner, 0, 3)
  const winner = phase === 'over' ? winnerOf(seats, pawns, claimed !== undefined && seen.has(claimed) ? claimed : null) : null
  if (phase === 'over' && winner === null) phase = 'roll'
  const pendingWin = phase === 'animating' && hasWon(pawns, seats[data.turn].color)
  const message =
    phase === 'over' && winner !== null
      ? { k: 'won', who: winner }
      : (sanitizeNote(data.message) ?? { k: 'yourTurn', who: seats[data.turn].color })
  const log = Array.isArray(data.log)
    ? data.log.map(sanitizeNote).filter((note): note is Note => note !== null).slice(0, 14)
    : []

  let state: MatchState = {
    seats,
    pawns,
    turn: data.turn,
    phase,
    die,
    attempt,
    maxAttempts,
    legal: [],
    pendingWin,
    winner,
    message,
    log,
  }

  if (state.phase === 'move') {
    if (!state.die) {
      state = { ...state, phase: 'roll', die: null, legal: [] }
    } else {
      const legal = legalMoves(state.pawns, seats[state.turn].color, state.die)
      state = legal.length ? { ...state, legal } : { ...state, phase: 'stuck', legal: [] }
    }
  } else if (state.phase === 'animating') {
    state = reduce(state, { type: 'animDone' })
  }

  return state
}

export function loadMatch(): MatchState | null {
  const raw = storageGet(MATCH_KEY)
  if (!raw) return null
  try {
    const match = sanitizeMatch(JSON.parse(raw) as unknown)
    if (!match) storageRemove(MATCH_KEY)
    return match
  } catch {
    storageRemove(MATCH_KEY)
    return null
  }
}

export function saveMatch(match: MatchState | null): void {
  if (!match) {
    storageRemove(MATCH_KEY)
    return
  }
  storageSet(MATCH_KEY, JSON.stringify(match))
}
