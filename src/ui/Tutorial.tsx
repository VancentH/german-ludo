import { useEffect, useRef, useState } from 'react'
import { applyMove, legalMoves } from '../game/rules'
import { buildAnim } from '../game/match'
import { spaceId, type Move, type Pawn } from '../game/types'
import { useHop } from '../useHop'
import { t, type Key, type Lang } from '../i18n'
import { playCapture, playMove as playMoveSound, playRoll } from '../sound'
import { TUTORIAL_STEPS } from '../tutorialSteps'
import { Board, type BoardMark } from './Board'
import { Die } from './Die'
import { choiceMarks, moveForPawn, moveForSpace, refOf, toBoardPawns } from './present'

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms))

export function Tutorial({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const step = TUTORIAL_STEPS[index]
  const [pawns, setPawns] = useState<Pawn[]>(() => step.setup())
  const [die, setDie] = useState<number | null>(step.interaction === 'move' ? step.die : null)
  const [rollingTo, setRollingTo] = useState<number | null>(null)
  const [rollKey, setRollKey] = useState(0)
  const settleRef = useRef<((face: number) => void) | null>(null)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState<{ n: number; max: number } | null>(null)
  const hop = useHop()
  const indexRef = useRef(index)
  const live = useRef(true)
  indexRef.current = index

  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])

  function load(nextIndex: number) {
    const next = TUTORIAL_STEPS[nextIndex]
    if (!next) return
    hop.cancel()
    setIndex(nextIndex)
    setPawns(next.setup())
    setRollingTo(null)
    setBusy(false)
    setAttempt(null)
    setDie(next.interaction === 'move' ? next.die : null)
  }

  const waiting = !busy && rollingTo == null && (step.interaction === 'roll' || step.interaction === 'sequence')
  const moving = !busy && step.interaction === 'move' && step.die !== null
  const legal = moving ? legalMoves(pawns, 0, step.die ?? 1) : []

  function finishMove(move: Move, board: Pawn[], here: number) {
    setBusy(true)
    if (move.capture) playCapture()
    else playMoveSound()
    const anim = buildAnim(move, board)
    setPawns(applyMove(board, move))
    void hop.play(anim).then(async () => {
      if (!live.current || indexRef.current !== here) return
      await wait(420)
      if (!live.current || indexRef.current !== here) return
      load(here + 1)
    })
  }

  useEffect(() => {
    if (step.interaction !== 'move' || step.die == null) return
    const here = index
    const board = pawns
    const roll = step.die
    const moves = legalMoves(board, 0, roll)
    if (moves.length !== 1) return
    const timer = window.setTimeout(() => {
      if (!live.current || indexRef.current !== here) return
      finishMove(moves[0], board, here)
    }, 700)
    return () => window.clearTimeout(timer)
    // Auto-play only when this step has exactly one legal move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  function playTap(player: number, pawnIndex: number) {
    if (!moving || legal.length < 2) return
    const pawn = pawns.find((p) => p.player === player && p.index === pawnIndex)
    const move = moveForPawn(legal, player, pawnIndex) ?? (pawn ? moveForSpace(legal, spaceId(refOf(pawn))) : undefined)
    if (!move) return
    finishMove(move, pawns, index)
  }

  function throwDie(target: number) {
    playRoll()
    setRollKey((key) => key + 1)
    setRollingTo(target)
    return new Promise<number>((resolve) => {
      settleRef.current = resolve
    })
  }

  function onDieSettled(face: number) {
    setDie(face)
    setRollingTo(null)
    const resolve = settleRef.current
    settleRef.current = null
    resolve?.(face)
  }

  async function roll() {
    if (!waiting) return
    const here = index
    setBusy(true)
    if (step.interaction === 'sequence' && step.sequence) {
      for (let i = 0; i < step.sequence.length; i++) {
        setAttempt({ n: i + 1, max: step.sequence.length })
        const face = await throwDie(step.sequence[i])
        if (!live.current || indexRef.current !== here) return
        setDie(face)
        await wait(450)
        if (!live.current || indexRef.current !== here) return
      }
    } else if (step.die != null) {
      const face = await throwDie(step.die)
      if (!live.current || indexRef.current !== here) return
      setDie(face)
      await wait(450)
      if (!live.current || indexRef.current !== here) return
    }
    load(here + 1)
  }

  const marks: BoardMark[] = [
    ...choiceMarks(legal),
    ...(step.forbid ?? []).map((id) => ({ id, kind: 'forbid' as const })),
  ]
  const last = index === TUTORIAL_STEPS.length - 1
  const labels = [t(lang, 'color0'), t(lang, 'color1'), null, null]

  return (
    <section className="stage" data-screen="tutorial" data-step={step.id}>
      <div className="board-wrap">
        <Board
          pawns={toBoardPawns(pawns, legal, hop.override, hop.hopNonce)}
          marks={marks}
          tut={step.highlights}
          labels={labels}
          openSeat={t(lang, 'openSeat')}
          name={t(lang, 'title')}
          onPawn={playTap}
          onSpace={(id) => {
            const move = moveForSpace(legal, id)
            if (move) playTap(move.player, move.pawn)
          }}
        />
      </div>
      <aside className="panel">
        <p className="kicker">{t(lang, 'tutStep', { n: index + 1, max: TUTORIAL_STEPS.length })}</p>
        <h2>{t(lang, step.title as Key)}</h2>
        <p>{t(lang, step.body as Key)}</p>
        {attempt ? <p className="attempt">{t(lang, 'attemptLabel', { attempt: attempt.n, max: attempt.max })}</p> : null}
        {waiting ? <p className="hint">{t(lang, 'tutPromptRoll')}</p> : null}
        {moving && legal.length > 1 ? <p className="hint">{t(lang, 'tapPawn')}</p> : null}
        <Die
          face={die}
          rollingTo={rollingTo}
          rollKey={String(rollKey)}
          disabled={!waiting}
          highlight={step.highlights.includes('die')}
          label={t(lang, 'dieLabel')}
          onClick={() => void roll()}
          onSettled={onDieSettled}
        />
        <div className="tut-actions">
          <button className="btn" type="button" data-testid="tut-back" disabled={index === 0 || busy} onClick={() => load(index - 1)}>
            {t(lang, 'tutBack')}
          </button>
          <button
            className="btn primary"
            type="button"
            data-testid="tut-next"
            disabled={busy || step.interaction !== 'next'}
            onClick={() => (last ? onClose() : load(index + 1))}
          >
            {last ? t(lang, 'tutPlay') : t(lang, 'tutNext')}
          </button>
          <button className="btn ghost" type="button" data-testid="tut-skip" onClick={onClose}>
            {t(lang, 'tutSkip')}
          </button>
        </div>
      </aside>
    </section>
  )
}
