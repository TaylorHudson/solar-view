import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { clearApiSecret, getApiSecret, setApiSecret } from '../lib/api/config'

const schema = z.object({
  secret: z.string().trim().min(1, 'Informe o segredo configurado no Apps Script'),
})

type FormValues = z.infer<typeof schema>

export function SettingsPage() {
  const [configured, setConfigured] = useState(() => getApiSecret() !== '')
  const [saved, setSaved] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { secret: '' },
  })

  const onSubmit = (values: FormValues) => {
    setApiSecret(values.secret)
    setConfigured(true)
    setSaved(true)
    setConfirmRemove(false)
    reset()
  }

  const onRemove = () => {
    if (!confirmRemove) {
      setConfirmRemove(true)
      return
    }

    clearApiSecret()
    setConfigured(false)
    setSaved(false)
    setConfirmRemove(false)
  }

  return (
    <section className="card">
      <h2 className="text-lg font-semibold">Acesso à planilha</h2>
      <p className="mt-2 text-sm text-ink-soft">
        O segredo fica apenas neste navegador e é enviado ao Apps Script a cada consulta.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="block text-sm font-medium" htmlFor="secret">
            Segredo da API
          </label>
          <input
            className="field mt-2"
            id="secret"
            type="password"
            autoComplete="off"
            aria-invalid={Boolean(errors.secret)}
            aria-describedby={errors.secret ? 'secret-error' : 'secret-help'}
            {...register('secret')}
          />
          {errors.secret ? (
            <p className="mt-1 text-sm text-danger" id="secret-error" role="alert">
              {errors.secret.message}
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-soft" id="secret-help">
              Use o mesmo valor da propriedade SOLAR_VIEW_API_SECRET do script.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button className="button" type="submit">
            Salvar segredo
          </button>
          <button className="button button-secondary" type="button" onClick={onRemove} disabled={!configured}>
            {confirmRemove ? 'Confirmar remoção' : 'Remover segredo'}
          </button>
        </div>

        <p role="status" className="text-sm text-ink-soft">
          {saved ? 'Segredo salvo neste navegador.' : configured ? 'Segredo configurado neste navegador.' : 'Nenhum segredo configurado neste navegador.'}
        </p>
      </form>
    </section>
  )
}
