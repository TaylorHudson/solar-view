import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { SettingsPage } from './SettingsPage'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/ajustes']}>
      <Routes>
        <Route path="/ajustes" element={<SettingsPage />} />
        <Route path="/historico" element={<p>Tela inicial</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('tela de ajustes', () => {
  it('salva a chave e volta para a tela inicial', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByPlaceholderText('Digite sua chave'), 'segredo-teste')
    await user.click(screen.getByRole('button', { name: /salvar chave/i }))

    expect(localStorage.getItem('solar-view:api-secret')).toBe('segredo-teste')
    expect(await screen.findByText('Tela inicial')).toBeInTheDocument()
  })

  it('mostra erro quando a chave está vazia', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /salvar chave/i }))

    expect(screen.getByRole('alert')).toHaveTextContent(/informe a chave de acesso/i)
  })

  it('remove a chave somente após confirmação', async () => {
    const user = userEvent.setup()
    localStorage.setItem('solar-view:api-secret', 'segredo-teste')
    renderPage()

    const removeButton = screen.getByRole('button', { name: /remover chave/i })
    await user.click(removeButton)
    expect(localStorage.getItem('solar-view:api-secret')).toBe('segredo-teste')

    await user.click(screen.getByRole('button', { name: /confirmar remoção/i }))
    expect(localStorage.getItem('solar-view:api-secret')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent(/nenhuma chave configurada/i)
  })

  it('não mostra termos técnicos da integração', () => {
    renderPage()

    expect(screen.getByRole('heading', { name: 'Chave de acesso' })).toBeInTheDocument()
    expect(screen.queryByText(/apps script/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/navegador/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/planilha/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/solar_view_api_secret/i)).not.toBeInTheDocument()
  })
})
