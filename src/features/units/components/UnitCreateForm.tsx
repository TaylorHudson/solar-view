import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useSaveUnit } from '../hooks'
import { unitCreateSchema } from '../schemas'
import type { UnitCreateInput } from '../types'

interface UnitCreateFormProps {
  onCancel: () => void
  onSaved: () => void
}

export function UnitCreateForm({ onCancel, onSaved }: UnitCreateFormProps) {
  const save = useSaveUnit()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UnitCreateInput>({
    resolver: zodResolver(unitCreateSchema),
    defaultValues: { name: '', pdfId: '' },
    mode: 'onBlur',
  })

  return (
    <section className="card mb-4" aria-labelledby="new-unit-title">
      <h3 className="text-base font-semibold" id="new-unit-title">
        Nova unidade
      </h3>
      {save.isError && (
        <p className="mt-3 text-sm text-danger" role="alert">
          {save.error.message}
        </p>
      )}
      <form
        className="mt-4 space-y-4"
        noValidate
        onSubmit={handleSubmit((values) => {
          save.mutate(values, {
            onSuccess: () => {
              reset()
              onSaved()
            },
          })
        })}
      >
        <div>
          <label className="block text-sm font-medium" htmlFor="unit-name">
            Nome da unidade
          </label>
          <input
            className="field mt-2"
            id="unit-name"
            type="text"
            placeholder="Ex.: UC João"
            maxLength={80}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'unit-name-error' : undefined}
            {...register('name')}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-danger" id="unit-name-error" role="alert">
              {errors.name.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium" htmlFor="unit-pdf-id">
            ID do PDF (imutável)
          </label>
          <input
            className="field mt-2"
            id="unit-pdf-id"
            type="text"
            placeholder="Ex.: 5892663014"
            maxLength={40}
            aria-invalid={Boolean(errors.pdfId)}
            aria-describedby={errors.pdfId ? 'unit-pdf-id-error' : undefined}
            {...register('pdfId')}
          />
          {errors.pdfId && (
            <p className="mt-1 text-sm text-danger" id="unit-pdf-id-error" role="alert">
              {errors.pdfId.message}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="button" type="submit" disabled={save.isPending}>
            {save.isPending ? 'Salvando…' : 'Salvar unidade'}
          </button>
          <button className="button button-secondary" type="button" onClick={onCancel} disabled={save.isPending}>
            Cancelar
          </button>
        </div>
      </form>
    </section>
  )
}
