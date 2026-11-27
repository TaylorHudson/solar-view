import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useSaveUnit } from '../hooks'
import { unitUpdateSchema } from '../schemas'
import type { Unit } from '../types'

interface UnitEditFormProps {
  unit: Unit
  onDone: () => void
}

export function UnitEditForm({ unit, onDone }: UnitEditFormProps) {
  const save = useSaveUnit()
  const nameId = `unit-edit-name-${unit.id}`
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ name: string }>({
    resolver: zodResolver(unitUpdateSchema),
    defaultValues: { name: unit.name },
    mode: 'onBlur',
  })

  return (
    <form
      className="mt-4 space-y-4 border-t border-line pt-4"
      noValidate
      onSubmit={handleSubmit((values) => {
        save.mutate(
          { id: unit.id, name: values.name, pdfId: unit.pdfId },
          { onSuccess: () => onDone() },
        )
      })}
    >
      <h3 className="text-sm font-semibold">Editar unidade</h3>
      {save.isError && (
        <p className="text-sm text-danger" role="alert">
          {save.error.message}
        </p>
      )}
      <div>
        <label className="block text-sm font-medium" htmlFor={nameId}>
          Nome da unidade
        </label>
        <input
          className="field mt-2"
          id={nameId}
          type="text"
          placeholder="Ex.: UC João"
          maxLength={80}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? `${nameId}-error` : undefined}
          {...register('name')}
        />
        {errors.name && (
          <p className="mt-1 text-sm text-danger" id={`${nameId}-error`} role="alert">
            {errors.name.message}
          </p>
        )}
      </div>
      <p className="text-sm text-ink-soft">ID do PDF: {unit.pdfId} (imutável).</p>
      <div className="flex flex-wrap gap-3">
        <button className="button" type="submit" disabled={save.isPending}>
          {save.isPending ? 'Salvando…' : 'Salvar alterações'}
        </button>
        <button className="button button-secondary" type="button" onClick={onDone} disabled={save.isPending}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
