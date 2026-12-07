export interface PendingRoll {
  id: number
  value: number
}

export interface RollClock {
  nextId: number
  /** Id of the roll already issued for the current rolling phase. */
  openId: number | null
  pending: PendingRoll | null
}

export function freshRollClock(): RollClock {
  return { nextId: 1, openId: null, pending: null }
}

/** Issue one die value when a rolling phase opens. A later roll gets a new id. */
export function noteRolling(clock: RollClock, roll: () => number): RollClock {
  if (clock.openId != null) return clock
  const id = clock.nextId
  const value = roll()
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('die roll out of range')
  return { nextId: id + 1, openId: id, pending: { id, value } }
}

/** Forget the open roll when the phase leaves rolling, without reusing its id. */
export function noteIdle(clock: RollClock): RollClock {
  if (clock.openId == null) return clock
  return { ...clock, openId: null }
}
