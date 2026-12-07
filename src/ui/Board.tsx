import { pointOf, TRACK, GOALS, YARDS, yardAnchor } from '../game/geometry'
import { spaceId, type SpaceRef } from '../game/types'
import { BOARD, PAINT, choiceColor } from '../theme'
import { Piece } from './Piece'

export interface BoardPawn {
  player: number
  index: number
  space: SpaceRef
  at?: { x: number; y: number }
  legal: boolean
  effect?: 'hop' | 'knock' | 'fly'
  hopNonce: number
}

export interface BoardMark {
  id: string
  kind: 'dest' | 'capture' | 'forbid'
  /** Pawn this destination belongs to, when several pieces can move. */
  pawn?: number
}

interface Props {
  pawns: BoardPawn[]
  marks?: BoardMark[]
  tut?: string[]
  activePlayer?: number | null
  labels?: (string | null)[]
  openSeat?: string
  name?: string
  onPawn?: (player: number, index: number) => void
  onSpace?: (id: string) => void
}

function lit(id: string, tut: string[]): boolean {
  if (tut.includes(id)) return true
  const trackN = id.startsWith('t-') ? Number(id.slice(2)) : NaN
  if (!Number.isNaN(trackN) && tut.includes('track')) return true
  for (let player = 0; player < 4; player++) {
    const name = PAINT[player].id
    if (id === `t-${player * 10}` && (tut.includes(`start-${name}`) || tut.includes('track'))) return true
    if (id.startsWith(`g-${player}-`) && tut.includes(`goal-${name}`)) return true
    if (id.startsWith(`y-${player}-`) && tut.includes(`yard-${name}`)) return true
  }
  return false
}

export function Board({ pawns, marks = [], tut = [], activePlayer = null, labels, openSeat, name, onPawn, onSpace }: Props) {
  const focusing = tut.length > 0
  const markOf = new Map(marks.map((m) => [m.id, m]))
  const distinguish = pawns.filter((pawn) => pawn.legal).length > 1
  const emphasize = (id: string, group: string) => tut.includes(id) || (group !== 'track' && tut.includes(group))
  const seated = new Set(pawns.map((pawn) => pawn.player))

  return (
    <svg className="board" viewBox="0 0 560 560" role="img" aria-label={name}>
      <rect x="1.5" y="1.5" width="557" height="557" rx="28" fill={BOARD.field} stroke={BOARD.ink} strokeWidth="3" />
      <g opacity="0.07">
        {Array.from({ length: 28 }, (_, row) =>
          Array.from({ length: 28 }, (_, col) => (
            <circle key={`${row}-${col}`} cx={18 + col * 18} cy={18 + row * 18} r="1.2" fill={BOARD.ink} />
          )),
        )}
      </g>

      {TRACK.map((spot, index) => {
        if (index % 10 === 0) return null
        const id = `t-${index}`
        const entrance = index % 10 === 9
        const owner = entrance ? ((index + 1) / 10) % 4 : null
        return (
          <Cell
            key={id}
            id={id}
            tutId="track"
            pulse={emphasize(id, 'track')}
            cx={spot.x}
            cy={spot.y}
            kind="track"
            fill={BOARD.surface}
            focusing={focusing}
            bright={lit(id, tut)}
            marked={markOf.get(id)?.kind}
            markedPawn={markOf.get(id)?.pawn}
            dot={owner === null ? undefined : PAINT[owner].fill}
            onSpace={onSpace}
          />
        )
      })}

      {GOALS.map((lane, player) =>
        lane.map((spot, index) => {
          const id = `g-${player}-${index}`
          return (
            <Cell
              key={id}
              id={id}
              tutId={`goal-${PAINT[player].id}`}
              pulse={emphasize(id, `goal-${PAINT[player].id}`)}
              cx={spot.x}
              cy={spot.y}
              kind="goal"
              fill={PAINT[player].fill}
              opacity={0.4 + index * 0.2}
              focusing={focusing}
              bright={lit(id, tut)}
              marked={markOf.get(id)?.kind}
            markedPawn={markOf.get(id)?.pawn}
              onSpace={onSpace}
            />
          )
        }),
      )}

      {PAINT.map((paint, player) => {
        const spot = TRACK[player * 10]
        const id = `t-${player * 10}`
        const active = activePlayer === player
        return (
          <Cell
            key={paint.id}
            id={id}
            tutId={`start-${paint.id}`}
            pulse={emphasize(id, `start-${paint.id}`) || (active && !focusing)}
            cx={spot.x}
            cy={spot.y}
            kind="start"
            fill={paint.fill}
            focusing={focusing}
            bright={lit(id, tut) || active}
            marked={markOf.get(id)?.kind}
            markedPawn={markOf.get(id)?.pawn}
            onSpace={onSpace}
          />
        )
      })}

      <g transform="translate(280 280) scale(1.18)">
        <path d="M-16 -16 H16 L0 0 Z" fill={PAINT[0].fill} stroke={BOARD.ink} strokeWidth="2" strokeLinejoin="round" />
        <path d="M16 -16 V16 L0 0 Z" fill={PAINT[1].fill} stroke={BOARD.ink} strokeWidth="2" strokeLinejoin="round" />
        <path d="M16 16 H-16 L0 0 Z" fill={PAINT[2].fill} stroke={BOARD.ink} strokeWidth="2" strokeLinejoin="round" />
        <path d="M-16 16 V-16 L0 0 Z" fill={PAINT[3].fill} stroke={BOARD.ink} strokeWidth="2" strokeLinejoin="round" />
      </g>

      {YARDS.map((spots, player) => {
        const paint = PAINT[player]
        const xs = spots.map((spot) => spot.x)
        const ys = spots.map((spot) => spot.y)
        const pad = 22
        const x = Math.min(...xs) - pad
        const y = Math.min(...ys) - pad
        const w = Math.max(...xs) - Math.min(...xs) + pad * 2
        const h = Math.max(...ys) - Math.min(...ys) + pad * 2
        const taken = seated.has(player)
        return (
          <g key={paint.id}>
            <rect x={x} y={y} width={w} height={h} rx="8" fill={paint.home} stroke={BOARD.ink} strokeWidth="2" />
            {spots.map((spot, index) => {
              const id = `y-${player}-${index}`
              return (
                <Cell
                  key={id}
                  id={id}
                  tutId={`yard-${paint.id}`}
                  pulse={emphasize(id, `yard-${paint.id}`)}
                  cx={spot.x}
                  cy={spot.y}
                  kind="slot"
                  fill={BOARD.surface}
                  focusing={focusing}
                  bright={lit(id, tut)}
                  marked={markOf.get(id)?.kind}
                  markedPawn={markOf.get(id)?.pawn}
                  onSpace={onSpace}
                />
              )
            })}
            {!taken
              ? spots.map((spot, index) => (
                  <g key={`ghost-${index}`} transform={`translate(${spot.x - 14} ${spot.y - 14})`}>
                    <Piece player={player} ghost />
                  </g>
                ))
              : null}
          </g>
        )
      })}

      {pawns.map((pawn) => {
        const at = pawn.at ?? pointOf(pawn.space)
        const id = spaceId(pawn.space)
        const visible = !focusing || pawn.legal || lit(id, tut) || tut.includes(`pawn-${pawn.player}-${pawn.index}`)
        const motion = pawn.effect === 'knock' ? 'peg-knock' : pawn.effect === 'fly' ? 'peg-fly' : pawn.effect === 'hop' ? 'peg-hop' : undefined
        return (
          <g
            key={`${pawn.player}-${pawn.index}`}
            transform={`translate(${at.x} ${at.y})`}
            opacity={visible ? 1 : 0.35}
            data-testid={`pawn-${pawn.player}-${pawn.index}`}
            className={pawn.legal ? 'pawn legal' : 'pawn'}
            onClick={(event) => {
              event.stopPropagation()
              onPawn?.(pawn.player, pawn.index)
            }}
          >
            {pawn.legal ? (
              <ChoiceRing x={-24} y={-24} size={48} radius={12} color={distinguish ? choiceColor(pawn.index) : BOARD.dest} />
            ) : null}
            <g key={pawn.effect ? pawn.hopNonce : 'still'} className={motion}>
              <g transform="translate(-14 -14)">
                <Piece player={pawn.player} />
              </g>
            </g>
          </g>
        )
      })}

      {labels?.map((label, player) => {
        const at = yardAnchor(player)
        const paint = PAINT[player]
        const text = label ? `${paint.mark} ${label}` : openSeat
        if (!text) return null
        return (
          <text
            key={player}
            x={at.x}
            y={at.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="seat-label"
            fill={label ? paint.text : BOARD.faint}
            stroke="none"
          >
            {text}
          </text>
        )
      })}
    </svg>
  )
}

function ChoiceRing({ x, y, size, radius, color }: { x: number; y: number; size: number; radius: number; color: string }) {
  return (
    <g className="pulse-ring">
      <rect x={x} y={y} width={size} height={size} rx={radius} fill="none" stroke={BOARD.page} strokeWidth="8" />
      <rect x={x} y={y} width={size} height={size} rx={radius} fill="none" stroke={color} strokeWidth="4" />
    </g>
  )
}

function Cell({
  id,
  tutId,
  kind,
  cx,
  cy,
  fill,
  opacity = 1,
  focusing,
  bright,
  marked,
  markedPawn,
  pulse = false,
  dot,
  onSpace,
}: {
  id: string
  tutId: string
  kind: 'track' | 'start' | 'goal' | 'slot'
  cx: number
  cy: number
  fill: string
  opacity?: number
  focusing: boolean
  bright: boolean
  marked?: 'dest' | 'capture' | 'forbid'
  markedPawn?: number
  pulse?: boolean
  dot?: string
  onSpace?: (id: string) => void
}) {
  const hot = Boolean(onSpace && marked)
  const fade = !focusing || bright || marked ? 1 : 0.8
  const half = kind === 'slot' ? 14 : 18
  return (
    <g
      data-tut={tutId}
      data-space={id}
      opacity={fade}
      onClick={hot ? () => onSpace?.(id) : undefined}
      style={{ cursor: hot ? 'pointer' : undefined }}
    >
      {pulse ? (
        <rect x={cx - half - 4} y={cy - half - 4} width={(half + 4) * 2} height={(half + 4) * 2} rx="8" fill="none" stroke={BOARD.ink} strokeWidth="2" className="pulse-ring" />
      ) : null}
      {kind === 'goal' ? (
        <circle cx={cx} cy={cy} r={half - 2} fill={fill} stroke={BOARD.ink} strokeWidth="2" opacity={opacity} />
      ) : (
        <rect
          x={cx - half}
          y={cy - half}
          width={half * 2}
          height={half * 2}
          rx={kind === 'slot' ? 5 : kind === 'start' ? 12 : 12}
          fill={fill}
          stroke={BOARD.ink}
          strokeWidth={kind === 'slot' ? 1.5 : 2}
        />
      )}
      {dot ? <circle cx={cx} cy={cy} r="6" fill={dot} /> : null}
      {marked === 'dest' || marked === 'capture' ? (
        <ChoiceRing
          x={cx - half - 7}
          y={cy - half - 7}
          size={(half + 7) * 2}
          radius={12}
          color={markedPawn == null ? BOARD.dest : choiceColor(markedPawn)}
        />
      ) : null}
      {marked === 'forbid' ? (
        <g stroke={BOARD.forbid} strokeWidth="3" strokeLinecap="round">
          <line x1={cx - 10} y1={cy - 10} x2={cx + 10} y2={cy + 10} />
          <line x1={cx + 10} y1={cy - 10} x2={cx - 10} y2={cy + 10} />
        </g>
      ) : null}
      {hot ? <rect x={cx - half - 4} y={cy - half - 4} width={(half + 4) * 2} height={(half + 4) * 2} fill="transparent" /> : null}
    </g>
  )
}
