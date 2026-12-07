import { legalMoves, progressOf } from './rules'
import { TRACK_LEN, type Move, type Pawn } from './types'

function threat(pawns: readonly Pawn[], player: number, abs: number): number {
  let n = 0
  for (const pawn of pawns) {
    if (pawn.player === player || pawn.zone !== 'track') continue
    const dist = (abs - pawn.pos + TRACK_LEN) % TRACK_LEN
    if (dist >= 1 && dist <= 6) n++
  }
  return n
}

function scoreMove(pawns: readonly Pawn[], move: Move, roll: number): number {
  let score = 0
  if (move.capture) score += 110
  if (move.kind === 'enter') {
    const out = pawns.filter((p) => p.player === move.player && p.zone !== 'yard').length
    score += out < 2 ? 85 : 42
  }
  if (move.to.zone === 'goal') {
    score += 80 + move.to.pos * 10
    const othersHome = pawns.filter(
      (p) => p.player === move.player && p.zone === 'goal' && p.index !== move.pawn,
    ).length
    if (othersHome === 3) score += 400
  }
  if (move.kind === 'move') {
    const pawn = pawns.find((p) => p.player === move.player && p.index === move.pawn)
    if (pawn) score += (progressOf(pawn) + roll) * 0.45
  }
  if (move.to.zone === 'track') score -= threat(pawns, move.player, move.to.pos) * 14
  return score
}

export function chooseMove(
  pawns: readonly Pawn[],
  player: number,
  roll: number,
  rng: () => number = Math.random,
): Move | null {
  const moves = legalMoves(pawns, player, roll)
  if (!moves.length) return null
  let best = moves[0]
  let bestScore = -Infinity
  for (const move of moves) {
    const score = scoreMove(pawns, move, roll) + rng() * 0.05
    if (score > bestScore) {
      best = move
      bestScore = score
    }
  }
  return best
}
