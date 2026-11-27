import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ComparisonChart } from '../features/history/components/ComparisonChart'
import { MetricChart } from '../features/history/components/MetricChart'
import { buildComparisonSeries, buildEvolutionSeries, last12Months } from '../features/history/service'
import type { HistoryMetric } from '../features/history/types'
import { MonthSelect } from '../features/readings/components/MonthSelect'
import { useReadings } from '../features/readings/hooks'
import {
  availableYears,
  currentMonth,
  formatMonth,
  latestReadingMonth,
} from '../features/readings/service'
import { useUnits } from '../features/units/hooks'
import { getApiSecret } from '../lib/api/config'

const metrics: Array<{ key: HistoryMetric; title: string }> = [
  { key: 'consumedKwh', title: 'Energia consumida' },
  { key: 'injectedKwh', title: 'Energia injetada' },
  { key: 'balanceKwh', title: 'Saldo acumulado' },
]

export function HistoryPage() {
  const navigate = useNavigate()
  const hasSecret = getApiSecret() !== ''
  const [requestedUnitId, setRequestedUnitId] = useState('')
  const [requestedMonth, setRequestedMonth] = useState('')

  const unitsQuery = useUnits(hasSecret)
  const readingsQuery = useReadings(hasSecret)
  const months = last12Months()
  const units = unitsQuery.data ?? []
  const readings = readingsQuery.data ?? []
  const selectedUnitId =
    requestedUnitId !== '' && units.some((unit) => unit.id === requestedUnitId)
      ? requestedUnitId
      : (units[0]?.id ?? '')
  const selectedMonth = requestedMonth || latestReadingMonth(readings) || currentMonth()

  useEffect(() => {
    if (!hasSecret) navigate('/ajustes', { replace: true })
  }, [hasSecret, navigate])

  if (!hasSecret) return null

  const comparison = buildComparisonSeries(readings, units, selectedMonth)
  const queryError = unitsQuery.error ?? readingsQuery.error
  const queryErrorMessage = queryError instanceof Error ? queryError.message : 'Não foi possível carregar os dados.'

  return (
    <section>
      <div className="mb-5">
        <h2 className="text-lg font-semibold">Histórico</h2>
        <p className="mt-1 text-sm text-ink-soft">Últimos 12 meses e comparação mensal entre unidades.</p>
      </div>

      {unitsQuery.isLoading || readingsQuery.isLoading ? (
        <p className="card text-sm text-ink-soft" role="status">
          Carregando histórico…
        </p>
      ) : queryError ? (
        <div className="card" role="alert">
          <p className="text-sm text-danger">{queryErrorMessage}</p>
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
        <div className="card" role="status">
          <p className="text-sm text-ink-soft">
            Cadastre uma unidade para ver o histórico.{' '}
            <Link className="font-semibold text-brand-700 underline" to="/unidades">
              Ir para Unidades
            </Link>
          </p>
        </div>
      ) : readings.length === 0 ? (
        <div className="card" role="status">
          <p className="text-sm text-ink-soft">
            Ainda não há registros.{' '}
            <Link className="font-semibold text-brand-700 underline" to="/registros">
              Ir para Registros
            </Link>
          </p>
        </div>
      ) : (
        <>
          <div className="card mb-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium" htmlFor="history-unit">
                Unidade
              </label>
              <select
                className="field mt-2"
                id="history-unit"
                value={selectedUnitId}
                onChange={(event) => setRequestedUnitId(event.target.value)}
              >
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
              </select>
            </div>
            <MonthSelect
              id="history-month"
              label="Mês da comparação"
              value={selectedMonth}
              onChange={setRequestedMonth}
              years={availableYears(readings)}
            />
          </div>

          <div className="space-y-3">
            {metrics.map((metric) => (
              <MetricChart
                key={metric.key}
                title={metric.title}
                data={buildEvolutionSeries(readings, selectedUnitId, months, metric.key)}
              />
            ))}
          </div>

          <div className="mt-3">
            {comparison.length === 0 ? (
              <p className="card text-sm text-ink-soft" role="status">
                Nenhum registro em {formatMonth(selectedMonth)}.{' '}
                <Link className="font-semibold text-brand-700 underline" to="/registros">
                  Ir para Registros
                </Link>
              </p>
            ) : (
              <ComparisonChart data={comparison} month={selectedMonth} />
            )}
          </div>
        </>
      )}
    </section>
  )
}
