import { useEffect, useRef } from 'react'
import { formatMonth } from '../service'
import type { Reading } from '../types'

interface ConfirmDeleteReadingDialogProps {
  reading: Reading | null
  unitName: string
  isPending: boolean
  errorMessage?: string
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDeleteReadingDialog({
  reading,
  unitName,
  isPending,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmDeleteReadingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !reading) return

    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null

    if (typeof dialog.showModal === 'function') {
      dialog.showModal()
    } else {
      dialog.setAttribute('open', '')
    }
    confirmRef.current?.focus()

    return () => {
      if (dialog.open && typeof dialog.close === 'function') {
        dialog.close()
      } else {
        dialog.removeAttribute('open')
      }
      openerRef.current?.focus()
    }
  }, [reading])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-reading-title"
      aria-describedby="delete-reading-description"
      className="m-auto w-full max-w-md rounded-card border border-line bg-surface p-5 shadow-card"
      onCancel={(event) => {
        event.preventDefault()
        if (!isPending) onCancel()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isPending) onCancel()
      }}
    >
      {reading && (
        <>
          <h2 className="text-lg font-semibold" id="delete-reading-title">
            Excluir registro?
          </h2>
          <p className="mt-2 text-sm text-ink-soft" id="delete-reading-description">
            O registro de {formatMonth(reading.month)} da unidade “{unitName}” ficará oculto. Os dados originais serão mantidos.
          </p>
          {errorMessage && (
            <p className="mt-3 text-sm text-danger" role="alert">
              {errorMessage}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button className="button button-secondary" type="button" onClick={onCancel} disabled={isPending}>
              Cancelar
            </button>
            <button
              ref={confirmRef}
              className="button button-danger"
              type="button"
              onClick={onConfirm}
              disabled={isPending}
            >
              {isPending ? 'Excluindo…' : 'Excluir registro'}
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
