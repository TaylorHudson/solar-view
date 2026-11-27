import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmDeleteReadingDialog } from '../features/readings/components/ConfirmDeleteReadingDialog'
import { MonthSelect } from '../features/readings/components/MonthSelect'
import { ReadingForm } from '../features/readings/components/ReadingForm'
import { useDeleteReading, useReadings } from '../features/readings/hooks'
import { availableYears, formatMonth, sortReadingsByRecent } from '../features/readings/service'
import type { Reading } from '../features/readings/types'
import { useUnits } from '../features/units/hooks'
import { formatEnergy } from '../lib/energy'
import { getApiSecret } from '../lib/api/config'

export function ReadingsPage() {
  const navigate = useNavigate()
  const hasSecret = getApiSecret() !== ''
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingReading, setDeletingReading] = useState<Reading | null>(null)
  const [filterUnitId, setFilterUnitId] = useState('')
  const [filterMonth, setFilterMonth] = useState('')

  const unitsQuery = useUnits(hasSecret)
  const readingsQuery = useReadings(hasSecret)
  const deleteMutation = useDeleteReading()

  useEffect(() => {
    if (!hasSecret) navigate('/ajustes', { replace: true })
  }, [hasSecret, navigate])

  if (!hasSecret) return null

  const units = unitsQuery.data ?? []
  const readings = sortReadingsByRecent(readingsQuery.data ?? [], units)
  const unitNames = new Map(units.map((unit) => [unit.id, unit.name]))
  const visibleReadings = readings.filter(
    (reading) =>
      (filterUnitId === '' || reading.unitId === filterUnitId) &&
      (filterMonth === '' || reading.month === filterMonth),
  )
  const hasFilters = filterUnitId !== '' || filterMonth !== ''
  const queryError = unitsQuery.error ?? readingsQuery.error
  const queryErrorMessage = queryError instanceof Error ? queryError.message : 'Não foi possível carregar os dados.'

  const openDelete = (reading: Reading) => {
    deleteMutation.reset()
    setDeletingReading(reading)
  }

  const closeDelete = () => {
    if (!deleteMutation.isPending) setDeletingReading(null)
  }

  const confirmDelete = () => {
    if (!deletingReading) return
    deleteMutation.mutate(deletingReading.id, {
      onSuccess: () => setDeletingReading(null),
    })
  }

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Registros</h2>
          <p className="mt-1 text-sm text-ink-soft">Lançamentos mensais de energia por unidade.</p>
        </div>
        <button
          className="button"
          type="button"
          onClick={() => {
            setEditingId(null)
            setShowCreate(true)
          }}
          disabled={units.length === 0 || showCreate || editingId !== null || unitsQuery.isLoading || readingsQuery.isLoading}
        >
          <Plus className="size-4" aria-hidden="true" />
          Novo registro
        </button>
      </div>

      {unitsQuery.isLoading || readingsQuery.isLoading ? (
        <p className="card text-sm text-ink-soft" role="status">
          Carregando registros…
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
            Cadastre uma unidade antes de lançar registros.{' '}
            <Link className="font-semibold text-brand-700 underline" to="/unidades">
              Ir para Unidades
            </Link>
          </p>
        </div>
      ) : (
        <>
          <section className="mb-4 rounded-xl border border-line bg-brand-50 p-4" aria-labelledby="search-title">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-brand-700" id="search-title">
                  Buscar registros
                </h3>
                <p className="mt-1 text-sm text-ink-soft">
                  Use estes campos apenas para localizar lançamentos. Para criar, use “Novo registro”.
                </p>
              </div>
              <button
                className="button button-secondary"
                type="button"
                disabled={!hasFilters}
                onClick={() => {
                  setFilterUnitId('')
                  setFilterMonth('')
                }}
              >
                Limpar filtros
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium" htmlFor="filter-unit">
                  Unidade
                </label>
                <select
                  className="field mt-2"
                  id="filter-unit"
                  value={filterUnitId}
                  onChange={(event) => setFilterUnitId(event.target.value)}
                >
                  <option value="">Todas as unidades</option>
                  {units.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <MonthSelect
                  id="filter-month"
                  label="Mês"
                  value={filterMonth}
                  onChange={setFilterMonth}
                  years={availableYears(readings)}
                  allowEmpty
                />
              </div>
            </div>
          </section>

          {showCreate && (
            <ReadingForm
              units={units}
              readings={readings}
              onCancel={() => setShowCreate(false)}
              onDone={() => setShowCreate(false)}
            />
          )}

          {visibleReadings.length === 0 ? (
            <p className="card text-sm text-ink-soft" role="status">
              {readings.length === 0
                ? 'Nenhum registro cadastrado. Use “Novo registro” para começar.'
                : 'Nenhum registro corresponde aos filtros escolhidos.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {visibleReadings.map((reading) => {
                const unitName = unitNames.get(reading.unitId) ?? 'Unidade removida'
                return (
                  <li className="card" key={reading.id}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-semibold break-words">
                          {formatMonth(reading.month)} · {unitName}
                        </h3>
                        <dl className="mt-3 grid gap-2 text-sm">
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                            <dt className="text-ink-soft">Consumido</dt>
                            <dd className="min-w-0 break-words font-medium">{formatEnergy(reading.consumedKwh)}</dd>
                          </div>
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                            <dt className="text-ink-soft">Injetado</dt>
                            <dd className="min-w-0 break-words font-medium">{formatEnergy(reading.injectedKwh)}</dd>
                          </div>
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                            <dt className="text-ink-soft">Saldo</dt>
                            <dd
                              className={`min-w-0 break-words font-medium ${reading.balanceKwh < 0 ? 'text-danger' : ''}`.trim()}
                            >
                              {reading.balanceKwh < 0 && <span>Atenção: </span>}
                              {formatEnergy(reading.balanceKwh)}
                            </dd>
                          </div>
                        </dl>
                        {reading.note && <p className="mt-3 text-sm text-ink-soft break-words">{reading.note}</p>}
                      </div>
                      {editingId !== reading.id && (
                        <div className="flex shrink-0 gap-2">
                          <button
                            className="button button-secondary size-11 p-0"
                            type="button"
                            aria-label={`Editar registro de ${formatMonth(reading.month)} da unidade ${unitName}`}
                            onClick={() => {
                              setShowCreate(false)
                              setEditingId(reading.id)
                            }}
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </button>
                          <button
                            className="button button-secondary size-11 p-0"
                            type="button"
                            aria-label={`Excluir registro de ${formatMonth(reading.month)} da unidade ${unitName}`}
                            onClick={() => openDelete(reading)}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                    {editingId === reading.id && (
                      <ReadingForm
                        className="mt-4"
                        units={units}
                        readings={readings}
                        initialReading={reading}
                        onCancel={() => setEditingId(null)}
                        onDone={() => setEditingId(null)}
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <ConfirmDeleteReadingDialog
        reading={deletingReading}
        unitName={deletingReading ? (unitNames.get(deletingReading.unitId) ?? 'unidade removida') : ''}
        isPending={deleteMutation.isPending}
        errorMessage={deleteMutation.isError ? deleteMutation.error.message : undefined}
        onCancel={closeDelete}
        onConfirm={confirmDelete}
      />
    </section>
  )
}
