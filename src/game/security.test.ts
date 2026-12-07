import { describe, expect, it } from 'vitest'
import { formatNote, nameOf, t } from '../i18n'
import { createMatch, reduce, type MatchState } from './match'
import { applyMove, legalMoves } from './rules'
import type { Move, Pawn, Seat } from './types'

function pawn(player: number, index: number, zone: Pawn['zone'], pos: number): Pawn {
  return { player, index, zone, pos }
}

const seats: Seat[] = [
  { color: 0, name: '', kind: 'human' },
  { color: 1, name: '', kind: 'human' },
  { color: 2, name: '', kind: 'cpu' },
]

function rolling(): MatchState {
  return reduce(createMatch(seats), { type: 'requestRoll' })
}

describe('seat names', () => {
  it('stores a trimmed, bounded name and drops control and bidi characters', () => {
    const input: Seat[] = [
      { color: 0, name: '  小明\n\u202E  ', kind: 'human' },
      { color: 2, name: 'x'.repeat(40), kind: 'cpu' },
    ]
    const match = createMatch(input)
    expect(match.seats).not.toBe(input)
    expect(input[0].name).toContain('\u202E')
    expect(match.seats[0].name).toBe('小明')
    expect(match.seats[1].name).toBe('x'.repeat(16))
  })

  it('rejects a seat list that is not 2–4 distinct colors', () => {
    expect(() => createMatch([{ color: 0, name: '', kind: 'human' }])).toThrow(/Invalid seats/)
    expect(() =>
      createMatch([
        { color: 0, name: '', kind: 'human' },
        { color: 0, name: '', kind: 'cpu' },
      ]),
    ).toThrow(/Invalid seats/)
    expect(() =>
      createMatch([
        { color: 0, name: '', kind: 'human' },
        { color: 1, name: '', kind: 'cpu' },
        { color: 2, name: '', kind: 'cpu' },
        { color: 3, name: '', kind: 'human' },
        { color: 0, name: 'extra', kind: 'human' },
      ]),
    ).toThrow(/Invalid seats/)
  })

  it('shows placeholder text in a name as text', () => {
    const named: Seat[] = [
      { color: 0, name: '{n}', kind: 'human' },
      { color: 2, name: '{who}', kind: 'cpu' },
    ]
    expect(t('en', 'rolled', { who: '{n}', n: 4 })).toBe('{n} rolled 4')
    expect(t('zh-TW', 'logCapture', { who: '{other}', other: '藍', n: 3 })).toBe('{other}擲出 3，把藍送回角落。')
    expect(formatNote('en', { k: 'rolled', who: 0, n: 4 }, named)).toBe('{n} rolled 4')
    expect(nameOf('en', [{ color: 0, name: 'A\u202EB', kind: 'human' }], 0)).toBe('AB')
    expect(formatNote('en', { k: 'not-a-note', who: 0 }, named)).toBe('')
  })
})

describe('match actions', () => {
  it('accepts only an integer die from 1 to 6', () => {
    const state = rolling()
    for (const value of [Number.NaN, 0, 1.5, 7, Number.POSITIVE_INFINITY]) {
      expect(reduce(state, { type: 'revealDie', value })).toBe(state)
    }
    expect(reduce(state, { type: 'revealDie', value: 6 }).phase).toBe('move')
  })

  it('plays the move allowed by the board when the action names a different capture', () => {
    const pawns = [pawn(0, 0, 'track', 0), pawn(1, 0, 'track', 5), pawn(2, 0, 'track', 12)]
    const [legal] = legalMoves(pawns, 0, 5)
    expect(legal.capture).toEqual({ player: 1, index: 0 })
    const state: MatchState = {
      ...createMatch(seats),
      pawns,
      phase: 'move',
      die: 5,
      legal: [],
    }
    const forged: Move = { ...legal, capture: { player: 2, index: 0 } }
    const next = reduce(state, { type: 'choose', move: forged })
    expect(next.phase).toBe('animating')
    expect(next.pawns.find((p) => p.player === 1 && p.index === 0)?.zone).toBe('yard')
    expect(next.pawns.find((p) => p.player === 2 && p.index === 0)).toMatchObject({ zone: 'track', pos: 12 })
  })

  it('leaves the board unchanged for a destination the rules do not allow', () => {
    const pawns = [pawn(0, 0, 'track', 0), pawn(1, 0, 'track', 5)]
    const [legal] = legalMoves(pawns, 0, 5)
    const state: MatchState = {
      ...createMatch(seats.slice(0, 2)),
      pawns,
      phase: 'move',
      die: 5,
      legal: [legal],
    }
    const elsewhere: Move = { ...legal, to: { zone: 'goal', player: 1, pos: 0 }, capture: null }
    expect(reduce(state, { type: 'choose', move: elsewhere })).toBe(state)
    expect(reduce(state, { type: 'choose', move: {} as Move })).toBe(state)
    const applied = applyMove(pawns, { ...legal, capture: { player: 2, index: 0 } })
    expect(applied.find((p) => p.player === 1 && p.index === 0)?.zone).toBe('track')
    expect(applied.find((p) => p.player === 0 && p.index === 0)?.pos).toBe(0)
  })
})
