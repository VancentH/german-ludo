import { describe, expect, it } from 'vitest'
import { createMatch, reduce, type MatchState } from './game/match'
import { freshRollClock, noteIdle, noteRolling, type RollClock } from './rollId'
import type { Pawn, Seat } from './game/types'

function trackGame(kind: Seat['kind']): MatchState {
  const seats: Seat[] = [
    { color: 0, name: 'Cat', kind },
    { color: 2, name: 'Dog', kind: 'cpu' },
  ]
  const state = createMatch(seats)
  const pawns: Pawn[] = state.pawns.map((pawn) =>
    pawn.player === 0 && pawn.index === 0 ? { ...pawn, zone: 'track', pos: 4 } : pawn,
  )
  return { ...state, pawns }
}

/** Play scripted rolls through the same clock the board uses. A 6 on attempt 1 grants a bonus roll. */
function playScript(kind: Seat['kind'], faces: number[]) {
  let state = trackGame(kind)
  let clock = freshRollClock()
  const queue = [...faces]
  const issued: { id: number; value: number; turn: number; attempt: number }[] = []

  for (let guard = 0; guard < 40 && queue.length; guard++) {
    if (state.phase === 'roll') state = reduce(state, { type: 'requestRoll' })
    if (state.phase === 'rolling') {
      const next = noteRolling(clock, () => queue.shift()!)
      expect(next, 'a new rolling phase must issue a roll').not.toBe(clock)
      expect(next.pending).not.toBeNull()
      issued.push({
        id: next.pending!.id,
        value: next.pending!.value,
        turn: state.turn,
        attempt: state.attempt,
      })
      clock = next
      state = reduce(state, { type: 'revealDie', value: next.pending!.value })
      expect(state.die).toBe(next.pending!.value)
      clock = noteIdle(clock)
      if (!queue.length) break
    }
    if (state.phase === 'move') {
      expect(state.legal.length).toBeGreaterThan(0)
      state = reduce(state, { type: 'choose', move: state.legal[0] })
    }
    if (state.phase === 'animating') state = reduce(state, { type: 'animDone' })
    if (state.phase === 'stuck') state = reduce(state, { type: 'pass' })
  }

  expect(queue).toEqual([])
  return { state, issued }
}

describe('bonus rolls after a 6 on attempt 1', () => {
  it('gives a human a new roll id and uses that value', () => {
    const { state, issued } = playScript('human', [6, 4])
    expect(issued.map((roll) => roll.attempt)).toEqual([1, 1])
    expect(issued.map((roll) => `${roll.turn}:${roll.attempt}`)).toEqual(['0:1', '0:1'])
    expect(issued.map((roll) => roll.id)).toEqual([1, 2])
    expect(issued.map((roll) => roll.value)).toEqual([6, 4])
    expect(state.die).toBe(4)
    expect(state.phase).toBe('move')
  })

  it('gives a computer the same fresh bonus roll', () => {
    const { state, issued } = playScript('cpu', [6, 2])
    expect(issued.map((roll) => roll.id)).toEqual([1, 2])
    expect(issued.map((roll) => `${roll.turn}:${roll.attempt}`)).toEqual(['0:1', '0:1'])
    expect(state.die).toBe(2)
    expect(state.seats[0].kind).toBe('cpu')
  })

  it('settles several bonus rolls in a row', () => {
    const { state, issued } = playScript('human', [6, 6, 3])
    expect(issued.map((roll) => roll.id)).toEqual([1, 2, 3])
    expect(issued.map((roll) => roll.value)).toEqual([6, 6, 3])
    expect(new Set(issued.map((roll) => `${roll.turn}:${roll.attempt}`)).size).toBe(1)
    expect(state.die).toBe(3)
    expect(state.phase).toBe('move')
  })
})

describe('roll clock', () => {
  it('does not issue a second value while the same roll is open', () => {
    let clock: RollClock = freshRollClock()
    clock = noteRolling(clock, () => 6)
    const again = noteRolling(clock, () => 1)
    expect(again).toBe(clock)
    expect(again.pending).toEqual({ id: 1, value: 6 })
  })
})
