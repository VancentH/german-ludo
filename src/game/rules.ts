import { GOAL_LEN, PAWN_COUNT, STARTS, TRACK_LEN, type Move, type Pawn, type SpaceRef } from './types'

export function progressOf(pawn: Pawn): number {
  if (pawn.zone === 'yard') return -1
  if (pawn.zone === 'goal') return TRACK_LEN + pawn.pos
  return (pawn.pos - STARTS[pawn.player] + TRACK_LEN) % TRACK_LEN
}

function at(player: number, progress: number): SpaceRef {
  if (progress >= TRACK_LEN) return { zone: 'goal', player, pos: progress - TRACK_LEN }
  return { zone: 'track', pos: (STARTS[player] + progress) % TRACK_LEN }
}

function originOf(pawn: Pawn): SpaceRef {
  if (pawn.zone === 'track') return { zone: 'track', pos: pawn.pos }
  if (pawn.zone === 'goal') return { zone: 'goal', player: pawn.player, pos: pawn.pos }
  return { zone: 'yard', player: pawn.player, pos: pawn.pos }
}

export function occupant(pawns: readonly Pawn[], space: SpaceRef): Pawn | undefined {
  if (space.zone === 'track') return pawns.find((p) => p.zone === 'track' && p.pos === space.pos)
  if (space.zone === 'goal') {
    return pawns.find((p) => p.zone === 'goal' && p.player === space.player && p.pos === space.pos)
  }
  return pawns.find((p) => p.zone === 'yard' && p.player === space.player && p.pos === space.pos)
}

function geometricMoves(pawns: readonly Pawn[], player: number, roll: number): Move[] {
  const moves: Move[] = []
  const mine = pawns.filter((p) => p.player === player)

  if (roll === 6) {
    const start = STARTS[player]
    const onStart = occupant(pawns, { zone: 'track', pos: start })
    if (!onStart || onStart.player !== player) {
      for (const pawn of mine) {
        if (pawn.zone !== 'yard') continue
        const from = originOf(pawn)
        const to: SpaceRef = { zone: 'track', pos: start }
        moves.push({
          player,
          kind: 'enter',
          pawn: pawn.index,
          from,
          to,
          capture: onStart ? { player: onStart.player, index: onStart.index } : null,
          path: [from, to],
        })
      }
    }
  }

  for (const pawn of mine) {
    if (pawn.zone === 'yard') continue
    const progress = progressOf(pawn)
    const dest = progress + roll
    if (dest > TRACK_LEN + GOAL_LEN - 1) continue
    const path: SpaceRef[] = [originOf(pawn)]
    let capture: Move['capture'] = null
    let ok = true
    for (let step = progress + 1; step <= dest; step++) {
      const space = at(player, step)
      path.push(space)
      const occ = occupant(pawns, space)
      if (space.zone === 'goal') {
        if (occ) {
          ok = false
          break
        }
      } else if (step === dest) {
        if (occ?.player === player) {
          ok = false
          break
        }
        if (occ && occ.player !== player) capture = { player: occ.player, index: occ.index }
      }
    }
    if (!ok) continue
    moves.push({
      player,
      kind: 'move',
      pawn: pawn.index,
      from: path[0],
      to: path[path.length - 1],
      capture,
      path,
    })
  }

  return moves
}

export function legalMoves(pawns: readonly Pawn[], player: number, roll: number): Move[] {
  let moves = geometricMoves(pawns, player, roll)

  const waiting = pawns.some((p) => p.player === player && p.zone === 'yard')
  const blocker = pawns.find((p) => p.player === player && p.zone === 'track' && p.pos === STARTS[player])
  if (waiting && blocker) {
    const sub = moves.filter((m) => m.kind === 'move' && m.pawn === blocker.index)
    if (sub.length) moves = sub
  }

  if (moves.some((m) => m.capture)) moves = moves.filter((m) => m.capture)

  if (roll === 6 && moves.some((m) => m.kind === 'enter')) moves = moves.filter((m) => m.kind === 'enter')

  return moves
}

export function freeYardSlot(pawns: readonly Pawn[], player: number): number {
  const taken = new Set(pawns.filter((p) => p.player === player && p.zone === 'yard').map((p) => p.pos))
  let slot = 0
  while (taken.has(slot)) slot++
  return slot
}

function destinationAllowed(move: Move): boolean {
  const pos = move.to.pos
  if (!Number.isInteger(pos) || pos < 0) return false
  if (move.to.zone === 'track') return pos < TRACK_LEN
  if (!Number.isInteger(move.to.player) || move.to.player !== move.player) return false
  if (move.to.zone === 'goal') return pos < GOAL_LEN
  if (move.to.zone === 'yard') return pos < PAWN_COUNT
  return false
}

export function applyMove(pawns: readonly Pawn[], move: Move): Pawn[] {
  const copy = () => pawns.map((p) => ({ ...p }))
  // A capture may only send home the opponent who is actually standing on the destination.
  if (!destinationAllowed(move)) return copy()
  const mover = pawns.find((p) => p.player === move.player && p.index === move.pawn)
  if (!mover) return copy()
  const occ = occupant(pawns, move.to)
  const capture = move.capture
  if (capture) {
    if (!occ || occ.player === move.player || occ.player !== capture.player || occ.index !== capture.index) {
      return copy()
    }
  } else if (occ) {
    return copy()
  }
  const next = copy()
  if (capture) {
    const cap = next.find((p) => p.player === capture.player && p.index === capture.index)
    if (!cap) return copy()
    const slot = freeYardSlot(next, cap.player)
    cap.zone = 'yard'
    cap.pos = slot
  }
  const moved = next.find((p) => p.player === move.player && p.index === move.pawn)
  if (!moved) return copy()
  moved.zone = move.to.zone
  moved.pos = move.to.pos
  return next
}

export function hasWon(pawns: readonly Pawn[], player: number): boolean {
  const mine = pawns.filter((p) => p.player === player)
  return mine.length === PAWN_COUNT && mine.every((p) => p.zone === 'goal')
}

/** Up to three rolls for a 6: nothing on the track, and no goal pawn can advance. */
export function needsThreeTries(pawns: readonly Pawn[], player: number): boolean {
  if (pawns.some((p) => p.player === player && p.zone === 'track')) return false
  for (let roll = 1; roll <= 6; roll++) {
    const moves = legalMoves(pawns, player, roll)
    if (moves.some((m) => m.kind === 'move' && m.from.zone === 'goal')) return false
  }
  return true
}

export function initialPawns(players: readonly number[]): Pawn[] {
  const pawns: Pawn[] = []
  for (const player of players) {
    for (let i = 0; i < PAWN_COUNT; i++) pawns.push({ player, index: i, zone: 'yard', pos: i })
  }
  return pawns
}
