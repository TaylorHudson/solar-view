import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ReadingForm } from '../features/readings/components/ReadingForm'
import { useReadings } from '../features/readings/hooks'
import { useUnits } from '../features/units/hooks'
import { getApiSecret } from '../lib/api/config'

interface ReadingFormPageProps {
  mode: 'create' | 'edit'
}

export function ReadingFormPage({ mode }: ReadingFormPageProps) {
  const navigate = useNavigate()
  const { id } = useParams()
  const hasSecret = getApiSecret() !== ''
  const isEdit = mode === 'edit'
  const unitsQuery = useUnits(hasSecret)
  const readingsQuery = useReadings(hasSecret)
  const units = unitsQuery.data ?? []
  const readings = readingsQuery.data ?? []
  const reading = isEdit ? readings.find((candidate) => candidate.id === id) : undefined
  const isLoading = unitsQuery.isLoading || readingsQuery.isLoading
  const queryError = unitsQuery.error ?? readingsQuery.error
  const errorMessage = queryError instanceof Error ? queryError.message : 'Não foi possível carregar os dados.'
  const title = isEdit ? 'Editar registro' : 'Novo registro'

  useEffect(() => {
    if (!hasSecret) {
      navigate('/ajustes', { replace: true })
      return
    }
    if (isEdit && !isLoading && !queryError && !reading) {
      navigate('/registros', { replace: true })
    }
  }, [hasSecret, isEdit, isLoading, navigate, queryError, reading])

  if (!hasSecret) return null

  const done = () => navigate('/registros', { replace: true })

  return (
    <section className="card" aria-labelledby="reading-form-title">
      <h2 className="text-lg font-semibold" id="reading-form-title">
        {title}
      </h2>
      {isLoading ? (
        <p className="mt-4 text-sm text-ink-soft" role="status">
          Carregando registro…
        </p>
      ) : queryError ? (
        <div className="mt-4" role="alert">
          <p className="text-sm text-danger">{errorMessage}</p>
          <button
            className="button button-secondary mt-4"
            type="button"
            onClick={() => {
              unitsQuery.refetch()
              readingsQuery.refetch()
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : units.length === 0 ? (
        <p className="mt-4 text-sm text-ink-soft" role="status">
          Cadastre uma unidade antes de lançar registros.{' '}
          <Link className="font-semibold text-brand-700 underline" to="/unidades">
            Ir para Unidades
          </Link>
        </p>
      ) : isEdit && !reading ? null : (
        <ReadingForm
          units={units}
          readings={readings}
          initialReading={reading}
          onCancel={() => navigate('/registros')}
          onDone={done}
        />
      )}
    </section>
  )
}
