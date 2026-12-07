import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { chooseMove } from '../game/ai'
import { buildAnim, type Action, type MatchState } from '../game/match'
import { spaceId } from '../game/types'
import { useHop } from '../useHop'
import { formatNote, nameOf, t, type Lang } from '../i18n'
import { freshRollClock, noteIdle, noteRolling, type PendingRoll } from '../rollId'
import { playCapture, playMove, playRoll, playWin } from '../sound'
import { PAINT } from '../theme'
import { Board } from './Board'
import { Die } from './Die'
import { Piece } from './Piece'
import { choiceMarks, moveForPawn, moveForSpace, refOf, toBoardPawns } from './present'
import { trapFocus, useModalDialog } from './useModalDialog'

type ToastItem = { id: number; text: string; capture: boolean }
const TOAST_LIMIT = 2
const TOAST_QUEUE = 4

export function Play({
  lang,
  match,
  dispatch,
  onNew,
}: {
  lang: Lang
  match: MatchState
  dispatch: (action: Action) => void
  onNew: () => void
}) {
  const hop = useHop()
  const [winDismissed, setWinDismissed] = useState(false)
  const logCount = useRef(match.log.length)
  const skipIntroSound = useRef(true)
  const seat = match.seats[match.turn]
  const human = seat.kind === 'human'
  const [pendingRoll, setPendingRoll] = useState<PendingRoll | null>(null)
  const rollClock = useRef(freshRollClock())
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastId = useRef(0)
  const toastQueue = useRef<ToastItem[]>([])
  const toastTimers = useRef<Map<number, number>>(new Map())
  const visibleToasts = useRef<ToastItem[]>([])
  const seenLog = useRef(match.log.length)

  function showToasts(next: ToastItem[]) {
    visibleToasts.current = next
    setToasts(next)
  }

  function retireToast(id: number) {
    toastTimers.current.delete(id)
    let next = visibleToasts.current.filter((item) => item.id !== id)
    const queued = toastQueue.current.shift()
    if (queued) {
      armToast(queued)
      next = [...next, queued]
    }
    showToasts(next)
  }

  function armToast(toast: ToastItem) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => retireToast(toast.id), reduced ? 2200 : 4200)
    toastTimers.current.set(toast.id, timer)
  }

  function pushToast(toast: ToastItem) {
    if (visibleToasts.current.length >= TOAST_LIMIT) {
      if (toastQueue.current.length < TOAST_QUEUE) toastQueue.current.push(toast)
      return
    }
    armToast(toast)
    showToasts([...visibleToasts.current, toast])
  }

  useEffect(() => {
    const timers = toastTimers.current
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (match.log.length <= seenLog.current) {
      seenLog.current = match.log.length
      return
    }
    const added = match.log.slice(0, match.log.length - seenLog.current).reverse()
    seenLog.current = match.log.length
    for (const note of added) {
      pushToast({
        id: ++toastId.current,
        text: formatNote(lang, note, match.seats),
        capture: note.k === 'logCapture',
      })
    }
    // Only notes that arrive while this screen is open become toasts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [match.log, lang, match.seats])

  useEffect(() => {
    if (match.phase !== 'rolling') {
      const idle = noteIdle(rollClock.current)
      if (idle !== rollClock.current) rollClock.current = idle
      return
    }
    const next = noteRolling(rollClock.current, () => 1 + Math.floor(Math.random() * 6))
    if (next === rollClock.current || !next.pending) return
    rollClock.current = next
    setPendingRoll(next.pending)
  }, [match.phase])

  useEffect(() => {
    if (match.phase !== 'retry') return
    const timer = window.setTimeout(() => dispatch({ type: 'retry' }), 900)
    return () => window.clearTimeout(timer)
  }, [match.phase, match.attempt, dispatch])

  useEffect(() => {
    if (match.phase !== 'stuck') return
    const timer = window.setTimeout(() => dispatch({ type: 'pass' }), 700)
    return () => window.clearTimeout(timer)
  }, [match.phase, match.turn, match.attempt, dispatch])

  useEffect(() => {
    if (match.phase !== 'roll' || match.seats[match.turn].kind !== 'cpu') return
    const timer = window.setTimeout(() => dispatch({ type: 'requestRoll' }), 560)
    return () => window.clearTimeout(timer)
  }, [match.phase, match.turn, match.message.k, match.seats, dispatch])

  const choosing = match.phase === 'move' && human && match.legal.length > 1

  useEffect(() => {
    setWinDismissed(false)
  }, [match.winner, match.phase])

  useEffect(() => {
    if (skipIntroSound.current) {
      skipIntroSound.current = false
    } else if (match.phase === 'rolling') {
      playRoll()
    } else if (match.phase === 'over') {
      playWin()
    }
  }, [match.phase, match.attempt, match.turn])

  useEffect(() => {
    if (match.log.length > logCount.current) {
      const note = match.log[0]
      if (note?.k === 'logCapture') playCapture()
      else playMove()
    }
    logCount.current = match.log.length
  }, [match.log])

  useEffect(() => {
    if (match.phase !== 'move') return
    const humanTurn = match.seats[match.turn].kind === 'human'
    if (humanTurn && match.legal.length !== 1) return
    const snapshot = match
    const delay = humanTurn ? 280 : 640
    const timer = window.setTimeout(() => {
      const move = humanTurn
        ? snapshot.legal[0]
        : chooseMove(snapshot.pawns, snapshot.seats[snapshot.turn].color, snapshot.die ?? 1)
      if (!move) return
      const anim = buildAnim(move, snapshot.pawns)
      dispatch({ type: 'choose', move })
      void hop.play(anim).then(() => dispatch({ type: 'animDone' }))
    }, delay)
    return () => window.clearTimeout(timer)
  }, [match.phase, match.turn, match.die, match, hop.play, dispatch])

  function playChoice(player: number, index: number) {
    if (!choosing) return
    const pawn = match.pawns.find((p) => p.player === player && p.index === index)
    const move = moveForPawn(match.legal, player, index) ?? (pawn ? moveForSpace(match.legal, spaceId(refOf(pawn))) : undefined)
    if (!move) return
    const anim = buildAnim(move, match.pawns)
    dispatch({ type: 'choose', move })
    void hop.play(anim).then(() => dispatch({ type: 'animDone' }))
  }

  const labels = [0, 1, 2, 3].map((color) => {
    const playing = match.seats.some((s) => s.color === color)
    return playing ? nameOf(lang, match.seats, color) : null
  })

  return (
    <section className="stage" data-screen="game">
      <div className="board-wrap">
        <Board
          pawns={toBoardPawns(match.pawns, choosing ? match.legal : [], hop.override, hop.hopNonce)}
          marks={choosing ? choiceMarks(match.legal) : []}
          activePlayer={match.phase === 'over' ? null : seat.color}
          labels={labels}
          openSeat={t(lang, 'openSeat')}
          name={t(lang, 'title')}
          onPawn={playChoice}
          onSpace={(id) => {
            const move = moveForSpace(match.legal, id)
            if (move) playChoice(move.player, move.pawn)
          }}
        />
      </div>
      <aside className="side">
        <section className="panel">
          <div className="status-row">
            <h2>{formatNote(lang, match.message, match.seats)}</h2>
            {match.maxAttempts > 1 && (match.phase === 'rolling' || match.phase === 'retry') ? (
              <span className="attempt">{t(lang, 'attemptLabel', { attempt: match.attempt, max: match.maxAttempts })}</span>
            ) : null}
          </div>
          <div className="die-row">
            <Die
              face={match.die}
              rollingTo={match.phase === 'rolling' ? (pendingRoll?.value ?? null) : null}
              rollKey={pendingRoll ? String(pendingRoll.id) : 'idle'}
              disabled={!human || match.phase !== 'roll'}
              label={match.die ? t(lang, 'dieShowing', { n: match.die }) : t(lang, 'dieLabel')}
              onClick={() => dispatch({ type: 'requestRoll' })}
              onSettled={(value) => {
                if (match.phase === 'rolling') dispatch({ type: 'revealDie', value })
              }}
            />
            <div className="turn-copy">
              {human && (match.phase === 'roll' || choosing) ? <span className="kicker">{t(lang, 'yourTurnLabel')}</span> : null}
              <p className="hint">
                {choosing
                  ? t(lang, 'tapPawn')
                  : match.phase === 'roll' && human
                    ? t(lang, 'tapDie')
                    : !human && (match.phase === 'roll' || match.phase === 'move')
                      ? t(lang, 'cpuThinking')
                      : ''}
              </p>
              <p className="key-hint">{t(lang, 'keyHint')}</p>
            </div>
          </div>
        </section>
        <section>
          <p className="kicker">{t(lang, 'playersTitle')}</p>
          <ul className="seats">
            {match.seats.map((s, index) => {
              const mine = match.pawns.filter((p) => p.player === s.color)
              const active = index === match.turn && match.phase !== 'over'
              const paint = PAINT[s.color]
              return (
                <li
                  key={s.color}
                  className={active ? 'is-turn' : undefined}
                  style={active ? { outline: `3px solid ${paint.fill}`, outlineOffset: 3 } : undefined}
                >
                  <Piece player={s.color} />
                  <div>
                    <span className="seat-name">
                      {paint.mark} {nameOf(lang, match.seats, s.color)}
                      {active ? <span style={{ color: paint.text, fontWeight: 500 }}>{` · ${t(lang, 'turnMark')}`}</span> : ''}
                    </span>
                    <span className="seat-meta">
                      {s.kind === 'cpu' ? t(lang, 'computer') : t(lang, 'human')}
                      {' · '}
                      {t(lang, 'homeCount', { n: mine.filter((p) => p.zone === 'goal').length })}
                      {' · '}
                      {t(lang, 'trackCount', { n: mine.filter((p) => p.zone === 'track').length })}
                      {' · '}
                      {t(lang, 'yardCount', { n: mine.filter((p) => p.zone === 'yard').length })}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </aside>
      <div className="toasts" data-testid="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <p key={toast.id} className={toast.capture ? 'toast capture' : 'toast'}>
            {toast.text}
          </p>
        ))}
      </div>
      <WinDialog
        open={match.phase === 'over' && !winDismissed}
        title={formatNote(lang, match.message, match.seats)}
        detail={t(lang, 'winDetail')}
        again={t(lang, 'playAgain')}
        onAgain={onNew}
        onDismiss={() => setWinDismissed(true)}
      />
    </section>
  )
}

function WinDialog({
  open,
  title,
  detail,
  again,
  onAgain,
  onDismiss,
}: {
  open: boolean
  title: string
  detail: string
  again: string
  onAgain: () => void
  onDismiss: () => void
}) {
  const ref = useModalDialog(open)
  const againRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (open) againRef.current?.focus()
  }, [open])
  return createPortal(
    <dialog
      ref={ref}
      className="win"
      aria-labelledby="win-title"
      data-testid="win-dialog"
      onKeyDown={trapFocus}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
    >
      <div className="card">
        <h2 id="win-title">{title}</h2>
        <p>{detail}</p>
        <button ref={againRef} className="btn primary" type="button" data-testid="play-again" onClick={onAgain}>
          {again}
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
