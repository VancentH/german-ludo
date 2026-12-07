import { useCallback, useEffect, useRef, useState } from 'react'
import { createMatch, reduce, type Action, type MatchState } from './game/match'
import { legalMoves } from './game/rules'
import type { Pawn, Seat } from './game/types'
import {
  loadLang,
  markTutorialSeen,
  saveLang,
  t,
  tutorialSeen,
  type Lang,
} from './i18n'
import { loadMatch, saveMatch } from './persist'
import { initSound, loadMuted, persistMuted, playMove } from './sound'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { Play } from './ui/Play'
import { RulesDialog } from './ui/RulesDialog'
import { Setup } from './ui/Setup'
import { Tutorial } from './ui/Tutorial'

type Screen = 'setup' | 'game' | 'tutorial'
type Demo = 'move' | 'win' | null
type PendingNew = { kind: 'setup' } | { kind: 'start'; seats: Seat[] } | null

function readDemo(): Demo {
  const value = new URLSearchParams(window.location.search).get('demo')
  return value === 'move' || value === 'win' ? value : null
}

function demoMove(): MatchState {
  const seats: Seat[] = [
    { color: 0, name: '', kind: 'human' },
    { color: 2, name: '', kind: 'cpu' },
  ]
  const pawns: Pawn[] = [
    { player: 0, index: 0, zone: 'track', pos: 4 },
    { player: 0, index: 1, zone: 'yard', pos: 1 },
    { player: 0, index: 2, zone: 'yard', pos: 2 },
    { player: 0, index: 3, zone: 'yard', pos: 3 },
    { player: 2, index: 0, zone: 'track', pos: 9 },
    { player: 2, index: 1, zone: 'yard', pos: 1 },
    { player: 2, index: 2, zone: 'yard', pos: 2 },
    { player: 2, index: 3, zone: 'yard', pos: 3 },
  ]
  return {
    ...createMatch(seats),
    pawns,
    phase: 'move',
    die: 5,
    legal: legalMoves(pawns, 0, 5),
    message: { k: 'rolled', who: 0, n: 5 },
  }
}

function demoWin(): MatchState {
  const seats: Seat[] = [
    { color: 0, name: '', kind: 'human' },
    { color: 2, name: '', kind: 'cpu' },
  ]
  const pawns: Pawn[] = seats.flatMap((seat) =>
    [0, 1, 2, 3].map((index) => ({ player: seat.color, index, zone: 'goal' as const, pos: index })),
  )
  return {
    ...createMatch(seats),
    pawns,
    phase: 'over',
    winner: 0,
    message: { k: 'won', who: 0 },
  }
}

function gameInProgress(match: MatchState | null): boolean {
  return Boolean(match && match.phase !== 'over')
}

export function App() {
  const demo = useRef(readDemo())
  const restored = useRef<MatchState | null>(demo.current ? null : loadMatch())
  const [lang, setLang] = useState<Lang>(loadLang)
  const [screen, setScreen] = useState<Screen>(() => {
    if (demo.current) return 'game'
    if (restored.current) return 'game'
    return tutorialSeen() ? 'setup' : 'tutorial'
  })
  const [returnTo, setReturnTo] = useState<Screen>('setup')
  const [match, setMatch] = useState<MatchState | null>(() => {
    if (demo.current === 'move') return demoMove()
    if (demo.current === 'win') return demoWin()
    return restored.current
  })
  const [rulesOpen, setRulesOpen] = useState(false)
  const [pendingNew, setPendingNew] = useState<PendingNew>(null)
  const [muted, setMuted] = useState(loadMuted)

  const dispatch = useCallback((action: Action) => {
    setMatch((current) => (current ? reduce(current, action) : current))
  }, [])

  useEffect(() => {
    initSound()
  }, [])

  useEffect(() => {
    saveLang(lang)
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-Hant'
    document.title = t(lang, 'title')
    document.querySelector('meta[name="description"]')?.setAttribute('content', t(lang, 'meta'))
  }, [lang])

  useEffect(() => {
    if (demo.current) return
    saveMatch(match)
  }, [match])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.repeat) return
      if (event.key !== 'Enter' && event.key !== ' ') return
      if (rulesOpen || pendingNew) return
      const target = event.target
      if (target instanceof Element && target.closest('input, textarea, select, button, a, dialog, [role="button"]')) return
      if (screen !== 'game' || !match) return
      const seat = match.seats[match.turn]
      if (match.phase !== 'roll' || seat?.kind !== 'human') return
      event.preventDefault()
      dispatch({ type: 'requestRoll' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch, match, pendingNew, rulesOpen, screen])

  function openTutorial() {
    setReturnTo(screen === 'game' ? 'game' : 'setup')
    setScreen('tutorial')
  }

  function closeTutorial() {
    markTutorialSeen()
    setScreen(returnTo === 'game' && match ? 'game' : 'setup')
  }

  function start(seats: Seat[]) {
    setPendingNew(null)
    setMatch(createMatch(seats))
    setScreen('game')
  }

  function requestNewFromHeader() {
    if (gameInProgress(match)) setPendingNew({ kind: 'setup' })
    else setScreen('setup')
  }

  function requestStart(seats: Seat[]) {
    if (gameInProgress(match)) setPendingNew({ kind: 'start', seats })
    else start(seats)
  }

  function confirmNew() {
    const pending = pendingNew
    setPendingNew(null)
    if (!pending || pending.kind === 'setup') setScreen('setup')
    else start(pending.seats)
  }

  function toggleSound() {
    const next = !muted
    persistMuted(next)
    setMuted(next)
    if (!next) playMove()
  }

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <h1>{t(lang, 'title')}</h1>
          <p>{t(lang, 'subtitle')}</p>
        </div>
        <div className="top-actions">
          <div className="lang" role="group" aria-label={t(lang, 'language')}>
            <button type="button" data-testid="lang-zh" aria-pressed={lang === 'zh-TW'} onClick={() => setLang('zh-TW')}>
              繁體中文
            </button>
            <button type="button" data-testid="lang-en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
              EN
            </button>
          </div>
          <button
            className={muted ? 'btn ghost' : 'btn'}
            type="button"
            data-testid="mute"
            aria-pressed={muted}
            onClick={toggleSound}
          >
            {muted ? t(lang, 'soundMuted') : t(lang, 'soundOn')}
          </button>
          <button className="btn" type="button" data-testid="how-to" onClick={openTutorial}>
            {t(lang, 'howToPlay')}
          </button>
          <button className="btn" type="button" data-testid="rules" onClick={() => setRulesOpen(true)}>
            {t(lang, 'rules')}
          </button>
          {screen === 'game' ? (
            <button className="btn primary" type="button" data-testid="new-game" onClick={requestNewFromHeader}>
              {t(lang, 'newGame')}
            </button>
          ) : null}
        </div>
      </header>
      {screen === 'setup' ? (
        <Setup lang={lang} canReturn={Boolean(match)} onReturn={() => setScreen('game')} onStart={requestStart} />
      ) : null}
      {screen === 'game' && match ? (
        <Play lang={lang} match={match} dispatch={dispatch} onNew={() => setScreen('setup')} />
      ) : null}
      {screen === 'tutorial' ? <Tutorial lang={lang} onClose={closeTutorial} /> : null}
      <RulesDialog lang={lang} open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <ConfirmDialog
        open={pendingNew !== null}
        title={t(lang, 'abandonAsk')}
        yesLabel={t(lang, 'abandonYes')}
        noLabel={t(lang, 'abandonNo')}
        onYes={confirmNew}
        onNo={() => setPendingNew(null)}
      />
    </div>
  )
}
