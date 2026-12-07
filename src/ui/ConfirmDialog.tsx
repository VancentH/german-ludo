import { createPortal } from 'react-dom'
import { trapFocus, useModalDialog } from './useModalDialog'

export function ConfirmDialog({
  open,
  title,
  yesLabel,
  noLabel,
  onYes,
  onNo,
}: {
  open: boolean
  title: string
  yesLabel: string
  noLabel: string
  onYes: () => void
  onNo: () => void
}) {
  const ref = useModalDialog(open)
  return createPortal(
    <dialog
      ref={ref}
      className="confirm"
      aria-labelledby="confirm-title"
      data-testid="confirm-dialog"
      onKeyDown={trapFocus}
      onCancel={(event) => {
        event.preventDefault()
        onNo()
      }}
    >
      <h2 id="confirm-title">{title}</h2>
      <div className="dialog-actions">
        <button className="btn" type="button" data-testid="confirm-no" onClick={onNo}>
          {noLabel}
        </button>
        <button className="btn primary" type="button" data-testid="confirm-yes" onClick={onYes}>
          {yesLabel}
        </button>
      </div>
    </dialog>,
    document.body,
  )
}
