import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useState } from 'react'
import { Controller, useForm, type Control } from 'react-hook-form'
import type { z } from 'zod'
import { centsToEnergyInput, formatEnergyInput, sanitizeEnergyInput } from '../../../lib/energy'
import type { Unit } from '../../units/types'
import { useSaveReading } from '../hooks'
import { readingSchema } from '../schemas'
import { availableYears, currentMonth } from '../service'
import { MonthSelect } from './MonthSelect'
import type { Reading, ReadingInput, ReadingSaveInput } from '../types'

type ReadingFormValues = z.input<typeof readingSchema>
type EnergyFieldName = 'consumedKwh' | 'injectedKwh' | 'balanceKwh'

interface EnergyFieldProps {
  control: Control<ReadingFormValues, unknown, ReadingInput>
  name: EnergyFieldName
  label: string
  inputId: string
  placeholder: string
  allowNegative?: boolean
  error?: string
}

interface ReadingFormProps {
  units: Unit[]
  readings: Reading[]
  initialReading?: Reading
  className?: string
  onCancel: () => void
  onDone: () => void
}

function toFormValues(reading: Reading): ReadingFormValues {
  return {
    unitId: reading.unitId,
    month: reading.month,
    consumedKwh: centsToEnergyInput(reading.consumedKwh),
    injectedKwh: centsToEnergyInput(reading.injectedKwh),
    balanceKwh: centsToEnergyInput(reading.balanceKwh),
    note: reading.note,
  }
}

function EnergyField({ control, name, label, inputId, placeholder, allowNegative = false, error }: EnergyFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div>
          <label className="block text-sm font-medium" htmlFor={inputId}>
            {label}
          </label>
          <div className="relative mt-2">
            <input
              className="field pr-16"
              id={inputId}
              type="text"
              inputMode="numeric"
              placeholder={placeholder}
              autoComplete="off"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${inputId}-error` : undefined}
              value={formatEnergyInput(field.value ?? '')}
              onBlur={field.onBlur}
              onChange={(event) => {
                const raw = event.target.value
                field.onChange(allowNegative && raw === '-' ? '-' : sanitizeEnergyInput(raw, allowNegative))
              }}
              ref={field.ref}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-soft" aria-hidden="true">
              kWh
            </span>
          </div>
          {error && (
            <p className="mt-1 text-sm text-danger" id={`${inputId}-error`} role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    />
  )
}

export function ReadingForm({ units, readings, initialReading, className = '', onCancel, onDone }: ReadingFormProps) {
  const save = useSaveReading()
  const formId = useId()
  const titleId = `${formId}-title`
  const [activeId, setActiveId] = useState(initialReading?.id)
  const [duplicateNotice, setDuplicateNotice] = useState('')
  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ReadingFormValues, unknown, ReadingInput>({
    resolver: zodResolver(readingSchema),
    defaultValues: initialReading
      ? toFormValues(initialReading)
      : { unitId: '', month: currentMonth(), consumedKwh: '', injectedKwh: '', balanceKwh: '', note: '' },
    mode: 'onBlur',
  })

  const selectedUnitId = watch('unitId')
  const selectedMonth = watch('month')

  useEffect(() => {
    if (!selectedUnitId || !selectedMonth) return

    const existing = readings.find(
      (reading) => reading.unitId === selectedUnitId && reading.month === selectedMonth,
    )
    if (existing && existing.id !== activeId) {
      reset(toFormValues(existing))
      setActiveId(existing.id)
      setDuplicateNotice('Já existe registro para esta UC neste mês. Os valores atuais foram carregados; salvar irá atualizá-lo.')
      return
    }
    if (!existing && activeId) setActiveId(undefined)
    if (!existing && duplicateNotice) setDuplicateNotice('')
  }, [activeId, duplicateNotice, readings, reset, selectedMonth, selectedUnitId])

  return (
    <section className={`card ${className}`.trim()} aria-labelledby={titleId}>
      <h3 className="text-base font-semibold" id={titleId}>
        {initialReading ? 'Editar registro' : 'Novo registro'}
      </h3>
      <p className="mt-2 text-sm text-brand-700" role="status">
        {duplicateNotice}
      </p>
      {save.isError && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {save.error.message}
        </p>
      )}
      <form
        className="mt-4 space-y-4"
        noValidate
        onSubmit={handleSubmit((values) => {
          const payload: ReadingSaveInput = { ...values, ...(activeId ? { id: activeId } : {}) }
          save.mutate(payload, { onSuccess: onDone })
        })}
      >
        <div>
          <label className="block text-sm font-medium" htmlFor={`${formId}-unit`}>
            Unidade consumidora
          </label>
          <select
            className="field mt-2"
            id={`${formId}-unit`}
            aria-invalid={Boolean(errors.unitId)}
            aria-describedby={errors.unitId ? `${formId}-unit-error` : undefined}
            {...register('unitId')}
          >
            <option value="">Selecione uma unidade</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
          {errors.unitId && (
            <p className="mt-1 text-sm text-danger" id={`${formId}-unit-error`} role="alert">
              {errors.unitId.message}
            </p>
          )}
        </div>
        <div>
          <MonthSelect
            id={`${formId}-month`}
            label="Mês de referência"
            value={watch('month')}
            onChange={(value) => setValue('month', value, { shouldValidate: true })}
            years={availableYears(readings)}
            invalid={Boolean(errors.month)}
          />
          {errors.month && (
            <p className="mt-1 text-sm text-danger" id={`${formId}-month-error`} role="alert">
              {errors.month.message}
            </p>
          )}
        </div>
        <EnergyField
          control={control}
          name="consumedKwh"
          label="Energia consumida"
          inputId={`${formId}-consumed`}
          placeholder="Ex.: 126830"
          error={errors.consumedKwh?.message}
        />
        <EnergyField
          control={control}
          name="injectedKwh"
          label="Energia injetada"
          inputId={`${formId}-injected`}
          placeholder="Ex.: 5000"
          error={errors.injectedKwh?.message}
        />
        <EnergyField
          control={control}
          name="balanceKwh"
          label="Saldo acumulado"
          inputId={`${formId}-balance`}
          placeholder="Ex.: -1234"
          allowNegative
          error={errors.balanceKwh?.message}
        />
        <div>
          <label className="block text-sm font-medium" htmlFor={`${formId}-note`}>
            Observação (opcional)
          </label>
          <textarea
            className="field mt-2 min-h-24"
            id={`${formId}-note`}
            placeholder="Ex.: leitura revisada"
            maxLength={500}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={errors.note ? `${formId}-note-error` : undefined}
            {...register('note')}
          />
          {errors.note && (
            <p className="mt-1 text-sm text-danger" id={`${formId}-note-error`} role="alert">
              {errors.note.message}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="button" type="submit" disabled={save.isPending}>
            {save.isPending ? 'Salvando…' : activeId ? 'Atualizar registro' : 'Salvar registro'}
          </button>
          <button className="button button-secondary" type="button" onClick={onCancel} disabled={save.isPending}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}
