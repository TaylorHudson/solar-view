import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiSecret } from '../lib/api/config'
import { ConfirmDeleteDialog } from '../features/units/components/ConfirmDeleteDialog'
import { useDeleteUnit, useUnits } from '../features/units/hooks'
import type { Unit } from '../features/units/types'

export function UnitsPage() {
  const navigate = useNavigate()
  const hasSecret = getApiSecret() !== ''
  const [deletingUnit, setDeletingUnit] = useState<Unit | null>(null)

  const unitsQuery = useUnits(hasSecret)
  const deleteMutation = useDeleteUnit()

  useEffect(() => {
    if (!hasSecret) navigate('/ajustes', { replace: true })
  }, [hasSecret, navigate])

  if (!hasSecret) return null

  const units = unitsQuery.data ?? []
  const queryErrorMessage = unitsQuery.error instanceof Error ? unitsQuery.error.message : 'Não foi possível carregar as unidades.'

  const openDelete = (unit: Unit) => {
    deleteMutation.reset()
    setDeletingUnit(unit)
  }

  const closeDelete = () => {
    if (!deleteMutation.isPending) setDeletingUnit(null)
  }

  const confirmDelete = () => {
    if (!deletingUnit) return
    deleteMutation.mutate(deletingUnit.id, {
      onSuccess: () => setDeletingUnit(null),
    })
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Unidades</h2>
          <p className="mt-1 text-sm text-ink-soft">Identifique cada UC pelo nome e pelo ID do PDF.</p>
        </div>
        <button
          className="button"
          type="button"
          onClick={() => navigate('/unidades/nova')}
          disabled={unitsQuery.isLoading}
        >
          <Plus className="size-4" aria-hidden="true" />
          Nova unidade
        </button>
      </div>

      {unitsQuery.isLoading ? (
        <p className="card text-sm text-ink-soft" role="status">
          Carregando unidades…
        </p>
      ) : unitsQuery.isError ? (
        <div className="card" role="alert">
          <p className="text-sm text-danger">{queryErrorMessage}</p>
          <button className="button button-secondary mt-4" type="button" onClick={() => unitsQuery.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : units.length === 0 ? (
        <p className="card text-sm text-ink-soft" role="status">
          Nenhuma unidade cadastrada. Use “Nova unidade” para começar.
        </p>
      ) : (
        <ul className="space-y-3">
          {units.map((unit) => (
            <li className="card" key={unit.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{unit.name}</h3>
                  <p className="mt-1 text-sm text-ink-soft">ID do PDF: {unit.pdfId}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    className="button button-secondary size-11 p-0"
                    type="button"
                    aria-label={`Editar ${unit.name}`}
                    onClick={() => navigate(`/unidades/${unit.id}/editar`)}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    className="button button-secondary size-11 p-0"
                    type="button"
                    aria-label={`Excluir ${unit.name}`}
                    onClick={() => openDelete(unit)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDeleteDialog
        unit={deletingUnit}
        isPending={deleteMutation.isPending}
        errorMessage={deleteMutation.isError ? deleteMutation.error.message : undefined}
        onCancel={closeDelete}
        onConfirm={confirmDelete}
      />
    </section>
  )
}
