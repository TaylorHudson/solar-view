import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsPage } from './SettingsPage'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('tela de ajustes', () => {
  it('salva o segredo no navegador', async () => {
    const user = userEvent.setup()
    render(<SettingsPage />)

    await user.type(screen.getByLabelText(/segredo da api/i), 'segredo-teste')
    await user.click(screen.getByRole('button', { name: /salvar segredo/i }))

    expect(localStorage.getItem('solar-view:api-secret')).toBe('segredo-teste')
    expect(screen.getByRole('status')).toHaveTextContent(/salvo neste navegador/i)
  })

  it('mostra erro quando o segredo está vazio', async () => {
    const user = userEvent.setup()
    render(<SettingsPage />)

    await user.click(screen.getByRole('button', { name: /salvar segredo/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(/informe o segredo/i)
  })

  it('remove o segredo somente após confirmação', async () => {
    const user = userEvent.setup()
    localStorage.setItem('solar-view:api-secret', 'segredo-teste')
    render(<SettingsPage />)

    const removeButton = screen.getByRole('button', { name: /remover segredo/i })
    await user.click(removeButton)
    expect(localStorage.getItem('solar-view:api-secret')).toBe('segredo-teste')

    await user.click(screen.getByRole('button', { name: /confirmar remoção/i }))
    expect(localStorage.getItem('solar-view:api-secret')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent(/nenhum segredo/i)
  })
})
