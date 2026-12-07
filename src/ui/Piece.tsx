import { BOARD, PAINT, type Animal } from '../theme'

function Shape({ animal }: { animal: Animal }) {
  if (animal === 'cat') {
    return (
      <>
        <path d="M4.5 11 L5.5 2.5 L11 7 Z" />
        <path d="M21.5 11 L20.5 2.5 L15 7 Z" />
        <ellipse cx="13" cy="15" rx="9" ry="8" />
      </>
    )
  }
  if (animal === 'dog') {
    return (
      <>
        <ellipse cx="5" cy="12" rx="3.2" ry="6.5" transform="rotate(18 5 12)" />
        <ellipse cx="21" cy="12" rx="3.2" ry="6.5" transform="rotate(-18 21 12)" />
        <ellipse cx="13" cy="13.5" rx="7.8" ry="8.5" />
      </>
    )
  }
  if (animal === 'bear') {
    return (
      <>
        <circle cx="6" cy="7.5" r="3.6" />
        <circle cx="20" cy="7.5" r="3.6" />
        <circle cx="13" cy="14.5" r="8.5" />
      </>
    )
  }
  return (
    <>
      <ellipse cx="9.5" cy="6.5" rx="2.6" ry="6" />
      <ellipse cx="16.5" cy="6.5" rx="2.6" ry="6" />
      <circle cx="13" cy="17" r="7.5" />
    </>
  )
}

export function Piece({ player, ghost }: { player: number; ghost?: boolean }) {
  const paint = PAINT[player]
  return (
    <svg className="piece" viewBox="0 0 26 26" width="28" height="28" aria-hidden="true" opacity={ghost ? 0.35 : 1}>
      <g fill={BOARD.ink} stroke={BOARD.ink} strokeWidth="3.6" strokeLinejoin="round">
        <Shape animal={paint.animal} />
      </g>
      <g fill={paint.fill}>
        <Shape animal={paint.animal} />
      </g>
    </svg>
  )
}
