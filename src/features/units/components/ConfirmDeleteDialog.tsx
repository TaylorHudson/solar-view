import { useEffect, useRef } from 'react'
import type { Unit } from '../types'

interface ConfirmDeleteDialogProps {
  unit: Unit | null
  isPending: boolean
  errorMessage?: string
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDeleteDialog({
  unit,
  isPending,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !unit) return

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
  }, [unit])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-unit-title"
      aria-describedby="delete-unit-description"
      className="m-auto w-full max-w-md rounded-card border border-line bg-surface p-5 shadow-card"
      onCancel={(event) => {
        event.preventDefault()
        if (!isPending) onCancel()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !isPending) onCancel()
      }}
    >
      {unit && (
        <>
          <h2 className="text-lg font-semibold" id="delete-unit-title">
            Excluir unidade?
          </h2>
          <p className="mt-2 text-sm text-ink-soft" id="delete-unit-description">
            A unidade “{unit.name}” ficará oculta na lista e nos gráficos. Os registros antigos serão mantidos.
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
              {isPending ? 'Excluindo…' : 'Excluir unidade'}
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}
