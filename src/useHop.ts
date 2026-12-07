import { useCallback, useEffect, useRef, useState } from 'react'
import { pointOf, type Point } from './game/geometry'
import type { Anim } from './game/match'
import type { SpaceRef } from './game/types'

export type PieceEffect = 'hop' | 'knock' | 'fly'

export interface PiecePose {
  space: SpaceRef
  at?: Point
  effect?: PieceEffect
}

function arc(from: Point, to: Point, steps: number): Point[] {
  const points: Point[] = []
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    points.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * 90,
    })
  }
  return points
}

export function useHop() {
  const [override, setOverride] = useState<Record<string, PiecePose> | null>(null)
  const [hopNonce, setHopNonce] = useState(0)
  const run = useRef(0)

  const cancel = useCallback(() => {
    run.current += 1
    setOverride(null)
  }, [])

  useEffect(() => cancel, [cancel])

  const play = useCallback((anim: Anim) => {
    const token = ++run.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || anim.path.length === 0) {
      setOverride(null)
      return Promise.resolve()
    }

    const frames: { map: Record<string, PiecePose>; wait: number }[] = []
    anim.path.forEach((space, index) => {
      const map: Record<string, PiecePose> = { [anim.moverKey]: { space, effect: 'hop' } }
      if (anim.capture) map[anim.capture.key] = { space: anim.capture.from }
      frames.push({ map, wait: index === 0 ? 0 : 145 })
    })

    if (anim.capture) {
      const from = pointOf(anim.capture.from)
      const to = pointOf(anim.capture.to)
      const landed = anim.path[anim.path.length - 1]
      frames.push({
        map: {
          [anim.moverKey]: { space: landed, effect: 'hop' },
          [anim.capture.key]: { space: anim.capture.from, effect: 'knock' },
        },
        wait: 280,
      })
      for (const at of arc(from, to, 7)) {
        frames.push({
          map: {
            [anim.moverKey]: { space: landed, effect: 'hop' },
            [anim.capture.key]: { space: anim.capture.to, at, effect: 'fly' },
          },
          wait: 55,
        })
      }
    }

    return new Promise<void>((resolve) => {
      let elapsed = 0
      frames.forEach((frame) => {
        elapsed += frame.wait
        window.setTimeout(() => {
          if (run.current !== token) return
          setOverride(frame.map)
          setHopNonce((n) => n + 1)
        }, elapsed)
      })
      window.setTimeout(() => {
        if (run.current !== token) return
        setOverride(null)
        resolve()
      }, elapsed + 40)
    })
  }, [])

  return { override, hopNonce, play, cancel }
}
