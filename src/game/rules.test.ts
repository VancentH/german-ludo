import { describe, expect, it } from 'vitest'
import { chooseMove } from './ai'
import { TRACK, GOALS, YARDS } from './geometry'
import { createMatch, reduce, type MatchState } from './match'
import {
  applyMove,
  freeYardSlot,
  hasWon,
  legalMoves,
  needsThreeTries,
  progressOf,
} from './rules'
import { STARTS, type Move, type Pawn, type Seat } from './types'

function pawn(player: number, index: number, zone: Pawn['zone'], pos: number): Pawn {
  return { player, index, zone, pos }
}

function yards(player: number, indexes: number[] = [0, 1, 2, 3]): Pawn[] {
  return indexes.map((index) => pawn(player, index, 'yard', index))
}

function only(moves: Move[], kind: Move['kind']): Move[] {
  return moves.filter((m) => m.kind === kind)
}

describe('board geometry', () => {
  it('is a closed loop of 40 evenly spaced spaces', () => {
    expect(TRACK).toHaveLength(40)
    const ids = new Set(TRACK.map((p) => `${p.x},${p.y}`))
    expect(ids.size).toBe(40)
    for (let i = 0; i < 40; i++) {
      const a = TRACK[i]
      const b = TRACK[(i + 1) % 40]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      expect(d).toBeGreaterThan(40)
      expect(d).toBeLessThan(55)
    }
  })

  it('gives each color 4 goals and 4 waiting circles', () => {
    expect(GOALS).toHaveLength(4)
    expect(YARDS).toHaveLength(4)
    for (const row of GOALS) expect(row).toHaveLength(4)
    for (const row of YARDS) expect(row).toHaveLength(4)
  })
})

describe('entering on a 6', () => {
  it('places a waiting pawn on the start circle and nowhere else', () => {
    const moves = legalMoves(yards(0), 0, 6)
    expect(moves).toHaveLength(4)
    expect(moves.every((m) => m.kind === 'enter' && m.to.zone === 'track' && m.to.pos === STARTS[0])).toBe(true)
    expect(moves[0].path).toHaveLength(2)
    const next = applyMove(yards(0), moves[0])
    const moved = next.find((p) => p.index === moves[0].pawn)!
    expect(moved).toMatchObject({ zone: 'track', pos: 0 })
    expect(progressOf(moved)).toBe(0)
  })

  it('does not enter on 1–5', () => {
    for (const roll of [1, 2, 3, 4, 5]) {
      expect(legalMoves(yards(0), 0, roll)).toHaveLength(0)
    }
  })

  it('captures an opponent standing on the start circle', () => {
    const pawns = [pawn(1, 0, 'track', 0), ...yards(0), ...yards(1, [1, 2, 3])]
    const moves = legalMoves(pawns, 0, 6)
    expect(moves.every((m) => m.capture?.player === 1)).toBe(true)
    const next = applyMove(pawns, moves[0])
    const victim = next.find((p) => p.player === 1 && p.index === 0)!
    expect(victim.zone).toBe('yard')
    expect(next.find((p) => p.player === 0 && p.index === moves[0].pawn)).toMatchObject({ zone: 'track', pos: 0 })
  })

  it('cannot enter onto your own pawn', () => {
    const pawns = [pawn(0, 0, 'track', 0), ...yards(0, [1, 2, 3])]
    const moves = legalMoves(pawns, 0, 6)
    expect(moves.some((m) => m.kind === 'enter')).toBe(false)
    expect(moves.some((m) => m.kind === 'move' && m.pawn === 0)).toBe(true)
    expect(moves.find((m) => m.pawn === 0)!.to).toMatchObject({ zone: 'track', pos: 6 })
  })

  it('sends a captured pawn to the first free waiting circle', () => {
    const pawns = [
      pawn(0, 0, 'track', 0),
      pawn(1, 0, 'track', 4),
      pawn(1, 1, 'yard', 0),
      pawn(1, 2, 'yard', 1),
      pawn(1, 3, 'yard', 3),
    ]
    expect(freeYardSlot(pawns, 1)).toBe(2)
    const move = legalMoves(pawns, 0, 4).find((m) => m.capture)
    expect(move).toBeTruthy()
    const next = applyMove(pawns, move!)
    expect(next.find((p) => p.player === 1 && p.index === 0)).toMatchObject({ zone: 'yard', pos: 2 })
  })
})

describe('moving, passing, and blocking your own pawn', () => {
  it('walks the rolled number and may pass other pawns', () => {
    const pawns = [pawn(0, 0, 'track', 0), pawn(1, 0, 'track', 3), pawn(0, 1, 'track', 2)]
    const moves = legalMoves(pawns, 0, 5).filter((m) => m.pawn === 0)
    expect(moves).toHaveLength(1)
    expect(moves[0].capture).toBeNull()
    expect(moves[0].to).toMatchObject({ zone: 'track', pos: 5 })
    expect(moves[0].path).toHaveLength(6)
    const next = applyMove(pawns, moves[0])
    expect(next.find((p) => p.player === 1 && p.index === 0)!.zone).toBe('track')
    expect(next.find((p) => p.player === 0 && p.index === 1)!.pos).toBe(2)
  })

  it('captures only when the final space holds an opponent', () => {
    const pawns = [pawn(0, 0, 'track', 0), pawn(1, 0, 'track', 5)]
    const [move] = legalMoves(pawns, 0, 5)
    expect(move.capture).toEqual({ player: 1, index: 0 })
    const next = applyMove(pawns, move)
    expect(next.find((p) => p.player === 1 && p.index === 0)!.zone).toBe('yard')
    expect(next.find((p) => p.player === 0 && p.index === 0)).toMatchObject({ zone: 'track', pos: 5 })
  })

  it('refuses to land on your own pawn but can pass it', () => {
    const blocked = [pawn(0, 0, 'track', 0), pawn(0, 1, 'track', 4)]
    expect(legalMoves(blocked, 0, 4).some((m) => m.pawn === 0)).toBe(false)
    const passing = [pawn(0, 0, 'track', 0), pawn(0, 1, 'track', 2)]
    const move = legalMoves(passing, 0, 4).find((m) => m.pawn === 0)
    expect(move?.to).toMatchObject({ zone: 'track', pos: 4 })
  })

  it('keeps a newly entered pawn on the track instead of the goal', () => {
    const move = legalMoves([pawn(0, 0, 'track', STARTS[0])], 0, 6)[0]
    expect(move.to.zone).toBe('track')
    expect(progressOf({ ...pawn(0, 0, 'track', 0), pos: (move.to as { pos: number }).pos })).toBe(6)
  })

  it('does not mutate the previous position', () => {
    const before = [pawn(0, 0, 'track', 0), pawn(1, 0, 'track', 3)]
    const copy = structuredClone(before)
    applyMove(before, legalMoves(before, 0, 3)[0])
    expect(before).toEqual(copy)
  })
})

describe('goal column', () => {
  it('requires an exact count and counts each goal circle', () => {
    const atDoor = [pawn(0, 0, 'track', 39)]
    expect(legalMoves(atDoor, 0, 1)[0].to).toMatchObject({ zone: 'goal', pos: 0 })
    expect(legalMoves(atDoor, 0, 4)[0].to).toMatchObject({ zone: 'goal', pos: 3 })
    expect(legalMoves(atDoor, 0, 5)).toHaveLength(0)
    expect(legalMoves([pawn(0, 0, 'goal', 3)], 0, 1)).toHaveLength(0)
  })

  it('does not let you jump a pawn already in the goal', () => {
    const pawns = [pawn(0, 0, 'track', 39), pawn(0, 1, 'goal', 0)]
    expect(legalMoves(pawns, 0, 1).some((m) => m.pawn === 0)).toBe(false)
    expect(legalMoves(pawns, 0, 2).some((m) => m.pawn === 0)).toBe(false)
    expect(legalMoves(pawns, 0, 1).find((m) => m.pawn === 1)?.to).toMatchObject({ zone: 'goal', pos: 1 })
    const inside = [pawn(0, 0, 'goal', 0), pawn(0, 1, 'goal', 1)]
    expect(legalMoves(inside, 0, 1).some((m) => m.pawn === 0)).toBe(false)
    expect(legalMoves(inside, 0, 2).some((m) => m.pawn === 0)).toBe(false)
    expect(legalMoves([pawn(0, 0, 'goal', 0)], 0, 2)[0].to).toMatchObject({ zone: 'goal', pos: 2 })
    expect(legalMoves([pawn(0, 0, 'goal', 0)], 0, 1)[0].to).toMatchObject({ zone: 'goal', pos: 1 })
  })

  it('passes an opponent on the last track space without capturing when entering home', () => {
    const pawns = [pawn(0, 0, 'track', 38), pawn(1, 0, 'track', 39)]
    const move = legalMoves(pawns, 0, 2)[0]
    expect(move.to).toMatchObject({ zone: 'goal', pos: 0 })
    expect(move.capture).toBeNull()
  })

  it('turns into the goal before stepping on its own start again', () => {
    const blue = pawn(1, 0, 'track', 9)
    expect(progressOf(blue)).toBe(39)
    expect(legalMoves([blue], 1, 1)[0].to).toMatchObject({ zone: 'goal', player: 1, pos: 0 })
  })

  it('wins when the fourth pawn enters the goal', () => {
    const pawns = [pawn(0, 0, 'track', 39), pawn(0, 1, 'goal', 1), pawn(0, 2, 'goal', 2), pawn(0, 3, 'goal', 3)]
    const [move] = legalMoves(pawns, 0, 1)
    const next = applyMove(pawns, move)
    expect(hasWon(next, 0)).toBe(true)
    expect(hasWon(pawns, 0)).toBe(false)
  })
})

describe('must enter, clear the start, and mandatory capture', () => {
  const pawns = [
    pawn(0, 0, 'track', 0),
    pawn(0, 1, 'track', 12),
    pawn(0, 2, 'yard', 2),
    pawn(0, 3, 'yard', 3),
    pawn(1, 0, 'track', 16),
  ]

  it('forces the pawn on the start circle to leave while others are waiting', () => {
    const moves = legalMoves(pawns, 0, 4)
    expect(moves).toHaveLength(1)
    expect(moves[0]).toMatchObject({ kind: 'move', pawn: 0 })
  })

  it('falls through when that start pawn cannot move', () => {
    const blocked = [pawn(0, 0, 'track', 0), pawn(0, 1, 'track', 3), pawn(0, 2, 'yard', 2), pawn(0, 3, 'track', 10)]
    const moves = legalMoves(blocked, 0, 3)
    expect(moves.some((m) => m.pawn === 0)).toBe(false)
    expect(moves.map((m) => m.pawn).sort()).toEqual([1, 3])
  })

  it('spends a 6 on entering when the start circle is free', () => {
    const open = [pawn(0, 0, 'track', 8), ...yards(0, [1, 2, 3])]
    const moves = legalMoves(open, 0, 6)
    expect(only(moves, 'enter')).toHaveLength(3)
    expect(only(moves, 'move')).toHaveLength(0)
  })

  it('makes a capture mandatory, ahead of bringing a pawn out', () => {
    const board = [pawn(0, 0, 'track', 4), pawn(1, 0, 'track', 9), ...yards(0, [1, 2, 3])]
    const moves = legalMoves(board, 0, 5)
    expect(moves).toHaveLength(1)
    expect(moves[0].capture?.player).toBe(1)
  })

  it('on a 6, prefers a real capture over a non-capturing entry', () => {
    const board = [pawn(0, 0, 'track', 3), pawn(1, 0, 'track', 9), ...yards(0, [1, 2, 3])]
    const moves = legalMoves(board, 0, 6)
    expect(moves.every((m) => m.capture)).toBe(true)
    expect(moves.some((m) => m.kind === 'enter')).toBe(false)
  })

  it('still clears the start circle before other captures', () => {
    const board = [
      pawn(0, 0, 'track', 0),
      pawn(0, 1, 'track', 10),
      pawn(1, 0, 'track', 14),
      pawn(0, 2, 'yard', 2),
      pawn(0, 3, 'yard', 3),
    ]
    const moves = legalMoves(board, 0, 4)
    expect(moves).toHaveLength(1)
    expect(moves[0]).toMatchObject({ pawn: 0, kind: 'move' })
    expect(moves[0].capture).toBeNull()
  })
})

describe('three tries and the extra roll', () => {
  it('allows three tries only when no track pawn can be saved by a goal move', () => {
    expect(needsThreeTries(yards(0), 0)).toBe(true)
    expect(needsThreeTries([pawn(0, 0, 'track', 4), ...yards(0, [1, 2, 3])], 0)).toBe(false)
    const finishedGoal = [pawn(0, 0, 'goal', 3), ...yards(0, [1, 2, 3])]
    expect(needsThreeTries(finishedGoal, 0)).toBe(true)
    const canSlide = [pawn(0, 0, 'goal', 0), ...yards(0, [1, 2, 3])]
    expect(needsThreeTries(canSlide, 0)).toBe(false)
  })

  it('keeps rolling until a 6 or the third miss, and a stuck 6 does not grant another turn', () => {
    const seats: Seat[] = [
      { color: 0, name: '', kind: 'human' },
      { color: 2, name: '', kind: 'human' },
    ]
    let state = createMatch(seats)
    state = reduce(state, { type: 'requestRoll' })
    expect(state.maxAttempts).toBe(3)
    state = reduce(state, { type: 'revealDie', value: 2 })
    expect(state.phase).toBe('retry')
    state = reduce(state, { type: 'retry' })
    state = reduce(state, { type: 'revealDie', value: 4 })
    expect(state.phase).toBe('retry')
    state = reduce(state, { type: 'retry' })
    state = reduce(state, { type: 'revealDie', value: 3 })
    expect(state.phase).toBe('stuck')
    state = reduce(state, { type: 'pass' })
    expect(state.turn).toBe(1)

    state = reduce(state, { type: 'requestRoll' })
    state = reduce(state, { type: 'revealDie', value: 6 })
    expect(state.phase).toBe('move')
    state = reduce(state, { type: 'choose', move: state.legal[0] })
    state = reduce(state, { type: 'animDone' })
    expect(state.phase).toBe('roll')
    expect(state.turn).toBe(1)

    const blocked: MatchState = {
      ...createMatch(seats),
      pawns: [pawn(0, 0, 'goal', 3), pawn(0, 1, 'goal', 2), pawn(0, 2, 'goal', 1), pawn(0, 3, 'goal', 0)],
      phase: 'rolling',
      attempt: 1,
      maxAttempts: 1,
      die: null,
    }
    const stuck = reduce(blocked, { type: 'revealDie', value: 6 })
    expect(stuck.phase).toBe('stuck')
    expect(stuck.message.k).toBe('sixUnused')
    expect(reduce(stuck, { type: 'pass' }).turn).toBe(1)
  })

  it('ends the game instead of granting an extra roll when a 6 brings the last pawn home', () => {
    const seats: Seat[] = [
      { color: 0, name: '', kind: 'human' },
      { color: 1, name: '', kind: 'cpu' },
    ]
    const pawns = [pawn(0, 0, 'track', 34), pawn(0, 1, 'goal', 1), pawn(0, 2, 'goal', 2), pawn(0, 3, 'goal', 3)]
    let state: MatchState = {
      ...createMatch(seats),
      pawns,
      phase: 'move',
      die: 6,
      legal: legalMoves(pawns, 0, 6),
    }
    expect(state.legal.some((m) => m.to.zone === 'goal')).toBe(true)
    state = reduce(state, { type: 'choose', move: state.legal.find((m) => m.to.zone === 'goal')! })
    state = reduce(state, { type: 'animDone' })
    expect(state.phase).toBe('over')
    expect(state.winner).toBe(0)
  })
})

describe('a full game', () => {
  function mulberry32(seed: number) {
    let a = seed >>> 0
    return () => {
      a |= 0
      a = (a + 0x6d2b79f5) | 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  function play(seed: number) {
    const seats: Seat[] = [0, 1, 2, 3].map((color) => ({ color, name: '', kind: 'cpu' as const }))
    let state = createMatch(seats)
    const rng = mulberry32(seed)
    for (let guard = 0; guard < 12000 && state.phase !== 'over'; guard++) {
      if (state.phase === 'roll') state = reduce(state, { type: 'requestRoll' })
      else if (state.phase === 'rolling') {
        state = reduce(state, { type: 'revealDie', value: 1 + Math.floor(rng() * 6) })
      } else if (state.phase === 'retry') state = reduce(state, { type: 'retry' })
      else if (state.phase === 'stuck') state = reduce(state, { type: 'pass' })
      else if (state.phase === 'move') {
        const move = chooseMove(state.pawns, state.seats[state.turn].color, state.die ?? 1, rng)
        expect(move, `seed ${seed} had no move`).not.toBeNull()
        state = reduce(state, { type: 'choose', move: move! })
      } else if (state.phase === 'animating') state = reduce(state, { type: 'animDone' })
    }
    return state
  }

  it('finishes under the base rules', () => {
    for (const seed of [1, 2, 7, 11]) {
      const end = play(seed)
      expect(end.phase, `seed ${seed}`).toBe('over')
      expect(end.winner).not.toBeNull()
      expect(hasWon(end.pawns, end.winner!)).toBe(true)
    }
  })

})
