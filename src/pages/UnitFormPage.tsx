import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { UnitCreateForm } from '../features/units/components/UnitCreateForm'
import { UnitEditForm } from '../features/units/components/UnitEditForm'
import { useUnits } from '../features/units/hooks'
import { getApiSecret } from '../lib/api/config'

interface UnitFormPageProps {
  mode: 'create' | 'edit'
}

export function UnitFormPage({ mode }: UnitFormPageProps) {
  const navigate = useNavigate()
  const { id } = useParams()
  const hasSecret = getApiSecret() !== ''
  const isEdit = mode === 'edit'
  const unitsQuery = useUnits(hasSecret && isEdit)
  const unit = isEdit ? unitsQuery.data?.find((candidate) => candidate.id === id) : undefined
  const title = isEdit ? 'Editar unidade' : 'Nova unidade'
  const errorMessage =
    unitsQuery.error instanceof Error ? unitsQuery.error.message : 'Não foi possível carregar a unidade.'

  useEffect(() => {
    if (!hasSecret) {
      navigate('/ajustes', { replace: true })
      return
    }
    if (isEdit && !unitsQuery.isLoading && !unitsQuery.isError && !unit) {
      navigate('/unidades', { replace: true })
    }
  }, [hasSecret, isEdit, navigate, unit, unitsQuery.isError, unitsQuery.isLoading])

  if (!hasSecret) return null

  const done = () => navigate('/unidades', { replace: true })

  return (
    <section className="card" aria-labelledby="unit-form-title">
      <h2 className="text-lg font-semibold" id="unit-form-title">
        {title}
      </h2>
      {isEdit && unitsQuery.isLoading ? (
        <p className="mt-4 text-sm text-ink-soft" role="status">
          Carregando unidade…
        </p>
      ) : isEdit && unitsQuery.isError ? (
        <div className="mt-4" role="alert">
          <p className="text-sm text-danger">{errorMessage}</p>
          <button className="button button-secondary mt-4" type="button" onClick={() => unitsQuery.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : isEdit && !unit ? null : isEdit && unit ? (
        <UnitEditForm unit={unit} onDone={done} />
      ) : (
        <UnitCreateForm onCancel={() => navigate('/unidades')} onSaved={done} />
      )}
    </section>
  )
}
