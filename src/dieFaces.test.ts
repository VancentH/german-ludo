import { describe, expect, it } from 'vitest'
import { REST, restAngles, visibleFace } from './dieFaces'

describe('die resting faces', () => {
  it('shows the rolled face once the tumble settles', () => {
    for (const face of [1, 2, 3, 4, 5, 6]) {
      const { rx, ry } = restAngles(face)
      expect(visibleFace(rx, ry)).toBe(face)
      expect(REST[face].length).toBeGreaterThan(0)
    }
  })

  it('keeps opposite faces summing to 7', () => {
    expect(visibleFace(0, 0) + visibleFace(0, 180)).toBe(7)
    expect(visibleFace(-90, 0) + visibleFace(90, 0)).toBe(7)
    expect(visibleFace(0, -90) + visibleFace(0, 90)).toBe(7)
  })
})
