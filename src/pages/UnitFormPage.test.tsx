import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiRequest } from '../lib/api-contract'
import { UnitFormPage } from './UnitFormPage'

const { callApiMock } = vi.hoisted(() => ({ callApiMock: vi.fn() }))
vi.mock('../lib/api/client', () => ({ callApi: callApiMock }))

const unit = {
  id: '9a2f7638-1543-4613-bbed-20dfd41fc7e8',
  pdfId: '5892663014',
  name: 'UC Antiga',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
}

beforeEach(() => {
  callApiMock.mockReset()
  callApiMock.mockImplementation(async (request: ApiRequest) => {
    if (request.action === 'bootstrap') {
      return { units: [unit], readings: [], serverTime: '2026-11-27T00:00:00.000Z' }
    }
    if (request.action === 'unit.save') {
      return {
        id: request.unit.id ?? 'unit-created',
        pdfId: request.unit.pdfId,
        name: request.unit.name,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-11-27T00:00:00.000Z',
        deletedAt: null,
      }
    }
    throw new Error(`Ação inesperada: ${request.action}`)
  })
  localStorage.clear()
  localStorage.setItem('solar-view:api-secret', 'segredo-teste')
})

afterEach(() => {
  cleanup()
})

function renderPage(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/unidades" element={<p>Lista de unidades</p>} />
          <Route path="/unidades/nova" element={<UnitFormPage mode="create" />} />
          <Route path="/unidades/:id/editar" element={<UnitFormPage mode="edit" />} />
          <Route path="/ajustes" element={<p>Tela de ajustes</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('tela de formulário de unidade', () => {
  it('redireciona para ajustes quando não há segredo', async () => {
    localStorage.removeItem('solar-view:api-secret')
    renderPage('/unidades/nova')

    expect(await screen.findByText('Tela de ajustes')).toBeInTheDocument()
  })

  it('salva a nova unidade e volta para a listagem', async () => {
    const user = userEvent.setup()
    renderPage('/unidades/nova')

    expect(screen.getByRole('heading', { name: 'Nova unidade' })).toBeInTheDocument()
    await user.type(screen.getByPlaceholderText('Ex.: UC João'), 'UC Criada')
    await user.type(screen.getByPlaceholderText('Ex.: 5892663014'), 'PDF-4')
    await user.click(screen.getByRole('button', { name: /salvar unidade/i }))

    expect(await screen.findByText('Lista de unidades')).toBeInTheDocument()
    expect(callApiMock).toHaveBeenCalledWith({
      action: 'unit.save',
      unit: { name: 'UC Criada', pdfId: 'PDF-4' },
    })
  })

  it('edita o nome mantendo o ID do PDF e volta para a listagem', async () => {
    const user = userEvent.setup()
    renderPage(`/unidades/${unit.id}/editar`)

    const nameInput = await screen.findByLabelText(/nome da unidade/i)
    expect(nameInput).toHaveValue('UC Antiga')
    await user.clear(nameInput)
    await user.type(nameInput, 'UC Renomeada')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByText('Lista de unidades')).toBeInTheDocument()
    expect(callApiMock).toHaveBeenCalledWith({
      action: 'unit.save',
      unit: { id: unit.id, name: 'UC Renomeada', pdfId: '5892663014' },
    })
  })

  it('volta para a listagem ao cancelar', async () => {
    const user = userEvent.setup()
    renderPage('/unidades/nova')

    await user.click(screen.getByRole('button', { name: /cancelar/i }))

    expect(await screen.findByText('Lista de unidades')).toBeInTheDocument()
  })
})
