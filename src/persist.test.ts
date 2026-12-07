import { beforeEach, describe, expect, it } from 'vitest'
import { createMatch, reduce } from './game/match'
import type { Seat } from './game/types'
import { loadMatch, saveMatch, sanitizeMatch } from './persist'

const memory = new Map<string, string>()
const store = {
  getItem: (key: string) => (memory.has(key) ? memory.get(key)! : null),
  setItem: (key: string, value: string) => {
    memory.set(key, value)
  },
  removeItem: (key: string) => {
    memory.delete(key)
  },
  clear: () => memory.clear(),
}

Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true })

const seats: Seat[] = [
  { color: 0, name: 'A', kind: 'human' },
  { color: 2, name: '', kind: 'cpu' },
]

beforeEach(() => memory.clear())

describe('match persistence', () => {
  it('round-trips an in-progress game', () => {
    const started = createMatch(seats)
    const rolling = reduce(started, { type: 'requestRoll' })
    const moving = reduce(rolling, { type: 'revealDie', value: 6 })
    saveMatch(moving)
    const loaded = loadMatch()
    expect(loaded?.phase).toBe('move')
    expect(loaded?.die).toBe(6)
    expect(loaded?.legal.length).toBeGreaterThan(0)
    expect(loaded?.seats[0].name).toBe('A')
    expect(loaded?.pawns).toEqual(moving.pawns)
  })

  it('drops a saved game when the payload is not a match', () => {
    localStorage.setItem('parcheesi.match.v1', '{"phase":"roll"}')
    expect(loadMatch()).toBeNull()
    expect(localStorage.getItem('parcheesi.match.v1')).toBeNull()
  })

  it('rejects an unfinished animation by resolving it', () => {
    const started = createMatch(seats)
    const rolling = reduce(started, { type: 'requestRoll' })
    const moving = reduce(rolling, { type: 'revealDie', value: 6 })
    const move = moving.legal[0]
    const animating = reduce(moving, { type: 'choose', move })
    expect(animating.phase).toBe('animating')
    const resolved = sanitizeMatch(animating)
    expect(resolved).not.toBeNull()
    expect(resolved?.phase === 'animating').toBe(false)
    expect(resolved?.pawns).toEqual(animating.pawns)
  })

  it('does not restore a win the board does not show', () => {
    const match = createMatch(seats)
    const forged = { ...match, phase: 'over' as const, winner: 0, pendingWin: true, message: { k: 'won', who: 0 } }
    const loaded = sanitizeMatch(forged)
    expect(loaded?.phase).not.toBe('over')
    expect(loaded?.winner).toBeNull()
    expect(loaded?.pendingWin).toBe(false)
  })

  it('keeps a win when that color is home', () => {
    const match = createMatch(seats)
    const pawns = match.pawns.map((pawn) => (pawn.player === 0 ? { ...pawn, zone: 'goal' as const, pos: pawn.index } : pawn))
    const loaded = sanitizeMatch({ ...match, pawns, phase: 'over', winner: 0, message: { k: 'won', who: 0 } })
    expect(loaded?.phase).toBe('over')
    expect(loaded?.winner).toBe(0)
  })

  it('drops a save whose pawns share a square or an identity', () => {
    const match = createMatch(seats)
    const pawns = match.pawns.map((pawn) => ({ ...pawn }))
    pawns[1] = { ...pawns[0] }
    expect(sanitizeMatch({ ...match, pawns })).toBeNull()
  })

  it('strips disguised characters from a saved name and ignores a non-integer roll in a note', () => {
    const match = createMatch(seats)
    const saved = {
      ...match,
      seats: match.seats.map((seat, index) => (index === 0 ? { ...seat, name: 'A\u202EB' } : seat)),
      message: { k: 'rolled', who: 0, n: Number.POSITIVE_INFINITY },
    }
    const loaded = sanitizeMatch(saved)
    expect(loaded?.seats[0].name).toBe('AB')
    expect(loaded?.message.n).toBeUndefined()
    expect(loaded?.message.who).toBe(0)
  })

  it('clears storage when the match is discarded', () => {
    saveMatch(createMatch(seats))
    saveMatch(null)
    expect(loadMatch()).toBeNull()
  })
})
