import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { clearApiSecret, getApiSecret, setApiSecret } from '../lib/api/config'

const schema = z.object({
  secret: z.string().trim().min(1, 'Informe a chave de acesso'),
})

type FormValues = z.infer<typeof schema>

export function SettingsPage() {
  const navigate = useNavigate()
  const [configured, setConfigured] = useState(() => getApiSecret() !== '')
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
    setConfirmRemove(false)
    reset()
    navigate('/historico', { replace: true })
  }

  const onRemove = () => {
    if (!confirmRemove) {
      setConfirmRemove(true)
      return
    }

    clearApiSecret()
    setConfigured(false)
    setConfirmRemove(false)
  }

  return (
    <section className="card" aria-labelledby="access-title">
      <h2 className="text-lg font-semibold" id="access-title">
        Chave de acesso
      </h2>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div>
          <label className="block text-sm font-medium" htmlFor="secret">
            Chave de acesso
          </label>
          <input
            className="field mt-2"
            id="secret"
            type="password"
            placeholder="Digite sua chave"
            autoComplete="off"
            aria-invalid={Boolean(errors.secret)}
            aria-describedby={errors.secret ? 'secret-error' : undefined}
            {...register('secret')}
          />
          {errors.secret && (
            <p className="mt-1 text-sm text-danger" id="secret-error" role="alert">
              {errors.secret.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button className="button" type="submit">
            Salvar chave
          </button>
          <button className="button button-secondary" type="button" onClick={onRemove} disabled={!configured}>
            {confirmRemove ? 'Confirmar remoção' : 'Remover chave'}
          </button>
        </div>

        <p role="status" className="text-sm text-ink-soft">
          {configured ? 'Chave configurada.' : 'Nenhuma chave configurada.'}
        </p>
      </form>
    </section>
  )
}
