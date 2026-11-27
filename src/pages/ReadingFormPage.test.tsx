import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Reading } from '../features/readings/types'
import type { Unit } from '../features/units/types'
import type { ApiRequest } from '../lib/api-contract'
import { ReadingFormPage } from './ReadingFormPage'

const { callApiMock } = vi.hoisted(() => ({ callApiMock: vi.fn() }))
vi.mock('../lib/api/client', () => ({ callApi: callApiMock }))

const unitA: Unit = {
  id: '1b4e28ba-2fa1-11d2-883f-0016d3cca427',
  pdfId: 'PDF-1',
  name: 'UC Alfa',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  deletedAt: null,
}

const unitB: Unit = {
  id: '2b4e28ba-2fa1-11d2-883f-0016d3cca427',
  pdfId: 'PDF-2',
  name: 'UC Beta',
  createdAt: '2026-02-01T00:00:00.000Z',
  updatedAt: '2026-02-01T00:00:00.000Z',
  deletedAt: null,
}

const reading: Reading = {
  id: '3b4e28ba-2fa1-11d2-883f-0016d3cca427',
  unitId: unitA.id,
  month: '2026-10',
  consumedKwh: 12345,
  injectedKwh: 5,
  balanceKwh: -1234,
  note: 'Revisado',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
  deletedAt: null,
}

beforeEach(() => {
  callApiMock.mockReset()
  callApiMock.mockImplementation(async (request: ApiRequest) => {
    if (request.action === 'bootstrap') {
      return { units: [unitA, unitB], readings: [reading], serverTime: '2026-11-27T00:00:00.000Z' }
    }
    if (request.action === 'reading.save') {
      return {
        ...request.reading,
        id: request.reading.id ?? 'reading-created',
        createdAt: '2026-10-01T00:00:00.000Z',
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

function renderPage(path = '/registros/novo') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/registros" element={<p>Lista de registros</p>} />
          <Route path="/registros/novo" element={<ReadingFormPage mode="create" />} />
          <Route path="/registros/:id/editar" element={<ReadingFormPage mode="edit" />} />
          <Route path="/ajustes" element={<p>Tela de ajustes</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('tela de formulário de registro', () => {
  it('redireciona para ajustes quando não há segredo', async () => {
    localStorage.removeItem('solar-view:api-secret')
    renderPage()

    expect(await screen.findByText('Tela de ajustes')).toBeInTheDocument()
  })

  it('avisa quando não há unidade cadastrada', async () => {
    callApiMock.mockImplementation(async (request: ApiRequest) => {
      if (request.action === 'bootstrap') {
        return { units: [], readings: [], serverTime: '2026-11-27T00:00:00.000Z' }
      }
      throw new Error(`Ação inesperada: ${request.action}`)
    })
    renderPage()

    expect(await screen.findByRole('link', { name: /ir para unidades/i })).toHaveAttribute('href', '/unidades')
    expect(screen.queryByLabelText(/energia consumida/i)).not.toBeInTheDocument()
  })

  it('salva o registro convertendo os valores para centésimos e volta à listagem', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByRole('heading', { name: 'Novo registro' })).toBeInTheDocument()
    expect(await screen.findByPlaceholderText('Ex.: 126830')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ex.: 5000')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ex.: -1234')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ex.: leitura revisada')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText(/unidade consumidora/i), unitA.id)
    await user.selectOptions(screen.getByLabelText(/mês de referência — mês/i), '12')
    await user.selectOptions(screen.getByLabelText(/mês de referência — ano/i), '2026')
    await user.type(screen.getByLabelText(/energia consumida/i), '12345')
    await user.type(screen.getByLabelText(/energia injetada/i), '5')
    await user.type(screen.getByLabelText(/saldo acumulado/i), '-1234')
    await user.type(screen.getByLabelText(/observação/i), 'Teste')

    expect(screen.getByLabelText(/energia consumida/i)).toHaveValue('123,45')
    expect(screen.getByLabelText(/energia injetada/i)).toHaveValue('0,05')
    expect(screen.getByLabelText(/saldo acumulado/i)).toHaveValue('-12,34')

    await user.click(screen.getByRole('button', { name: /salvar registro/i }))

    expect(await screen.findByText('Lista de registros')).toBeInTheDocument()
    expect(callApiMock).toHaveBeenCalledWith({
      action: 'reading.save',
      reading: {
        unitId: unitA.id,
        month: '2026-12',
        consumedKwh: 12345,
        injectedKwh: 5,
        balanceKwh: -1234,
        note: 'Teste',
      },
    })
  })

  it('monta o valor em kWh enquanto o usuário digita', async () => {
    const user = userEvent.setup()
    renderPage()

    const consumed = await screen.findByLabelText(/energia consumida/i)
    await user.type(consumed, '126830')

    expect(consumed).toHaveValue('1.268,30')
  })

  it('avisa e carrega os valores quando UC e mês já existem', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.selectOptions(await screen.findByLabelText(/unidade consumidora/i), unitA.id)
    await user.selectOptions(screen.getByLabelText(/mês de referência — mês/i), '10')
    await user.selectOptions(screen.getByLabelText(/mês de referência — ano/i), '2026')

    await waitFor(() => {
      expect(screen.getByText(/já existe registro para esta uc neste mês/i)).toBeInTheDocument()
    })
    expect(screen.getByLabelText(/energia consumida/i)).toHaveValue('123,45')
    expect(screen.getByRole('button', { name: /atualizar registro/i })).toBeInTheDocument()
  })

  it('edita o registro mantendo o id e volta à listagem', async () => {
    const user = userEvent.setup()
    renderPage(`/registros/${reading.id}/editar`)

    expect(screen.getByRole('heading', { name: 'Editar registro' })).toBeInTheDocument()
    const injected = await screen.findByLabelText(/energia injetada/i)
    expect(injected).toHaveValue('0,05')
    await user.clear(injected)
    await user.type(injected, '250')
    await user.click(screen.getByRole('button', { name: /atualizar registro/i }))

    expect(await screen.findByText('Lista de registros')).toBeInTheDocument()
    expect(callApiMock).toHaveBeenCalledWith({
      action: 'reading.save',
      reading: {
        id: reading.id,
        unitId: unitA.id,
        month: '2026-10',
        consumedKwh: 12345,
        injectedKwh: 250,
        balanceKwh: -1234,
        note: 'Revisado',
      },
    })
  })

  it('volta para a listagem ao cancelar', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: /cancelar/i }))

    expect(await screen.findByText('Lista de registros')).toBeInTheDocument()
  })
})
