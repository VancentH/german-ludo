import { useState } from 'react'
import type { Seat } from '../game/types'
import { t, type Lang } from '../i18n'
import { PAINT } from '../theme'
import { Board } from './Board'

function fresh(count: number): Seat[] {
  const colors = count === 2 ? [0, 2] : count === 3 ? [0, 1, 2] : [0, 1, 2, 3]
  return colors.map((color, index) => ({ color, name: '', kind: index === 0 ? 'human' : 'cpu' }))
}

export function Setup({
  lang,
  canReturn,
  onStart,
  onReturn,
}: {
  lang: Lang
  canReturn: boolean
  onStart: (seats: Seat[]) => void
  onReturn: () => void
}) {
  const [count, setCount] = useState(2)
  const [seats, setSeats] = useState<Seat[]>(() => fresh(2))

  function setCountTo(next: number) {
    setCount(next)
    setSeats(fresh(next))
  }

  return (
    <section className="stage" data-screen="setup">
      <div className="board-wrap">
        <Board pawns={[]} labels={[null, null, null, null]} openSeat={t(lang, 'openSeat')} name={t(lang, 'title')} />
      </div>
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          onStart(seats)
        }}
      >
        <div>
          <h2>{t(lang, 'setupTitle')}</h2>
          <p className="hint">{t(lang, 'humansHint')}</p>
        </div>
        <div>
          <p className="kicker">{t(lang, 'playerCount')}</p>
          <div className="count" role="group" aria-label={t(lang, 'playerCount')}>
          {[2, 3, 4].map((n) => (
            <button key={n} type="button" aria-pressed={count === n} onClick={() => setCountTo(n)}>
              {n}
            </button>
          ))}
          </div>
        </div>
        {count === 2 ? <p className="quiet">{t(lang, 'twoHint')}</p> : null}
        {seats.map((seat, index) => (
          <div className="seat-edit" key={seat.color}>
            <header>
              <span className="swatch" style={{ background: PAINT[seat.color].fill }} />
              <span className="mark-char" aria-hidden="true">
                {PAINT[seat.color].mark}
              </span>
              {t(lang, `color${seat.color}` as 'color0')}
            </header>
            <label className="field">
              <span className="field-label">{t(lang, 'nameLabel')}</span>
              <input
                placeholder={t(lang, 'namePh')}
                value={seat.name}
                maxLength={16}
                onChange={(event) => {
                  const name = event.target.value
                  setSeats((rows) => rows.map((row, i) => (i === index ? { ...row, name } : row)))
                }}
              />
            </label>
            <div className="kinds">
              <button
                type="button"
                aria-pressed={seat.kind === 'human'}
                onClick={() => setSeats((rows) => rows.map((row, i) => (i === index ? { ...row, kind: 'human' } : row)))}
              >
                {t(lang, 'human')}
              </button>
              <button
                type="button"
                aria-pressed={seat.kind === 'cpu'}
                onClick={() => setSeats((rows) => rows.map((row, i) => (i === index ? { ...row, kind: 'cpu' } : row)))}
              >
                {t(lang, 'computer')}
              </button>
            </div>
          </div>
        ))}
        <button className="btn primary" type="submit" data-testid="start-game">
          {t(lang, 'startGame')}
        </button>
        {canReturn ? (
          <button className="btn" type="button" onClick={onReturn}>
            {t(lang, 'backToGame')}
          </button>
        ) : null}
      </form>
    </section>
  )
}
