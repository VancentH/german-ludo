import { useEffect, useRef, useState } from 'react'
import { REST } from '../dieFaces'

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
}

const FACES = [
  { n: 1, className: 'face-1' },
  { n: 2, className: 'face-2' },
  { n: 3, className: 'face-3' },
  { n: 4, className: 'face-4' },
  { n: 5, className: 'face-5' },
  { n: 6, className: 'face-6' },
] as const

const TUMBLE_MS = 700
const SETTLE_MS = 350

export function Die({
  face,
  rollingTo,
  rollKey,
  disabled,
  label,
  highlight,
  onClick,
  onSettled,
}: {
  /** Last settled face. Null until the first roll finishes. */
  face: number | null
  /** Face this roll will settle on. Null when idle. */
  rollingTo: number | null
  /** Unique id for this throw. A bonus roll must not reuse an earlier id. */
  rollKey: string
  disabled: boolean
  label: string
  highlight?: boolean
  onClick: () => void
  onSettled?: (face: number) => void
}) {
  const [tumbling, setTumbling] = useState(false)
  const done = useRef<string | null>(null)
  const onSettledRef = useRef(onSettled)
  onSettledRef.current = onSettled

  useEffect(() => {
    if (rollingTo == null) {
      setTumbling(false)
      return
    }
    if (done.current === rollKey) return
    let cancelled = false
    let settle = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      done.current = rollKey
      queueMicrotask(() => {
        if (!cancelled) onSettledRef.current?.(rollingTo)
      })
      return () => {
        cancelled = true
      }
    }
    setTumbling(true)
    const spin = window.setTimeout(() => {
      setTumbling(false)
      settle = window.setTimeout(() => {
        if (cancelled || done.current === rollKey) return
        done.current = rollKey
        onSettledRef.current?.(rollingTo)
      }, SETTLE_MS)
    }, TUMBLE_MS)
    return () => {
      cancelled = true
      window.clearTimeout(spin)
      window.clearTimeout(settle)
    }
  }, [rollKey, rollingTo])

  const shown = (!tumbling && rollingTo != null ? rollingTo : face) ?? 1

  return (
    <button
      type="button"
      className={['die', highlight ? 'tut-target' : '', rollingTo != null ? 'is-rolling' : ''].filter(Boolean).join(' ')}
      data-testid="die"
      data-tut="die"
      aria-label={label}
      aria-busy={tumbling}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="scene">
        <span className="dice-shadow" />
        <span className={tumbling ? 'dice tumbling' : 'dice'} style={tumbling ? undefined : { transform: REST[shown] }}>
          {FACES.map((item) => (
            <span key={item.n} className={`face ${item.className}`}>
              {Array.from({ length: 9 }, (_, pip) => (
                <i key={pip} className={PIPS[item.n].includes(pip) ? 'on' : ''} />
              ))}
            </span>
          ))}
        </span>
      </span>
    </button>
  )
}
