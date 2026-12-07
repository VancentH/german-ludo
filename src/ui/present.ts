import type { PiecePose } from '../useHop'
import { buildAnim } from '../game/match'
import { spaceId, type Move, type Pawn, type SpaceRef } from '../game/types'
import type { BoardMark, BoardPawn } from './Board'

export function refOf(pawn: Pawn): SpaceRef {
  if (pawn.zone === 'track') return { zone: 'track', pos: pawn.pos }
  if (pawn.zone === 'goal') return { zone: 'goal', player: pawn.player, pos: pawn.pos }
  return { zone: 'yard', player: pawn.player, pos: pawn.pos }
}

export function toBoardPawns(
  pawns: readonly Pawn[],
  legal: readonly Move[],
  override: Record<string, PiecePose> | null,
  hopNonce: number,
): BoardPawn[] {
  const legalKeys = new Set(legal.map((m) => `${m.player}-${m.pawn}`))
  return pawns.map((pawn) => {
    const key = `${pawn.player}-${pawn.index}`
    const pose = override?.[key]
    return {
      player: pawn.player,
      index: pawn.index,
      space: pose?.space ?? refOf(pawn),
      at: pose?.at,
      legal: legalKeys.has(key),
      effect: pose?.effect,
      hopNonce,
    }
  })
}

export function moveForPawn(legal: readonly Move[], player: number, index: number): Move | undefined {
  return legal.find((m) => m.player === player && m.pawn === index)
}

export function moveForSpace(legal: readonly Move[], id: string): Move | undefined {
  return legal.find((m) => spaceId(m.to) === id)
}

/** Destinations for a choice. A square used by one pawn keeps that pawn's color. */
export function choiceMarks(legal: readonly Move[]): BoardMark[] {
  const groups = new Map<string, { kind: 'dest' | 'capture'; pawns: number[] }>()
  for (const move of legal) {
    const id = spaceId(move.to)
    const kind = move.capture ? 'capture' : 'dest'
    const row = groups.get(id)
    if (row) row.pawns.push(move.pawn)
    else groups.set(id, { kind, pawns: [move.pawn] })
  }
  const distinguish = legal.length > 1
  return [...groups.entries()].map(([id, row]) => ({
    id,
    kind: row.kind,
    pawn: distinguish && row.pawns.length === 1 ? row.pawns[0] : undefined,
  }))
}

export { buildAnim }
