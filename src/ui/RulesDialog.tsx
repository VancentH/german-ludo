import { createPortal } from 'react-dom'
import { t, type Key, type Lang } from '../i18n'
import { trapFocus, useModalDialog } from './useModalDialog'

const PARAS: Key[] = ['rulesIntro', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'rulesHouse']

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5 5 L15 15 M15 5 L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function RulesDialog({ lang, open, onClose }: { lang: Lang; open: boolean; onClose: () => void }) {
  const ref = useModalDialog(open)
  return createPortal(
    <dialog
      ref={ref}
      className="rules"
      onClose={onClose}
      onKeyDown={trapFocus}
      aria-labelledby="rules-title"
      data-testid="rules-dialog"
    >
      <header className="rules-head">
        <h2 id="rules-title">{t(lang, 'rules')}</h2>
        <button className="icon-btn" type="button" data-testid="rules-close-icon" aria-label={t(lang, 'close')} onClick={onClose}>
          <CloseIcon />
        </button>
      </header>
      <div className="rules-body">
        {PARAS.map((key) => (
          <p key={key}>{t(lang, key)}</p>
        ))}
      </div>
      <footer className="rules-actions">
        <button className="btn primary" type="button" data-testid="rules-close" onClick={onClose}>
          {t(lang, 'close')}
        </button>
      </footer>
    </dialog>,
    document.body,
  )
}
