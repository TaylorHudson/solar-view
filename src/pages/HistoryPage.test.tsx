import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Reading } from '../features/readings/types'
import type { Unit } from '../features/units/types'
import type { ApiRequest } from '../lib/api-contract'
import { HistoryPage } from './HistoryPage'

const { callApiMock } = vi.hoisted(() => ({ callApiMock: vi.fn() }))
vi.mock('../lib/api/client', () => ({ callApi: callApiMock }))

vi.mock('../features/history/components/MetricChart', () => ({
  MetricChart: ({ title, data }: { title: string; data: Array<{ value: number | null }> }) => (
    <div data-testid={`metric-${title}`}>
      <span>{title}</span>
      {data.map((point) => point.value ?? '-').join(',')}
    </div>
  ),
}))

vi.mock('../features/history/components/ComparisonChart', () => ({
  ComparisonChart: ({
    data,
    month,
  }: {
    data: Array<{ unitName: string; consumedKwh: number; injectedKwh: number }>
    month: string
  }) => (
    <div data-testid="comparison">
      {month}: {data.map((point) => `${point.unitName}=${point.consumedKwh}/${point.injectedKwh}`).join(',')}
    </div>
  ),
}))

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

const readings: Reading[] = [
  {
    id: '3b4e28ba-2fa1-11d2-883f-0016d3cca427',
    unitId: unitA.id,
    month: '2026-11',
    consumedKwh: 100,
    injectedKwh: 200,
    balanceKwh: 300,
    note: '',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    deletedAt: null,
  },
  {
    id: '4b4e28ba-2fa1-11d2-883f-0016d3cca427',
    unitId: unitB.id,
    month: '2026-10',
    consumedKwh: 12345,
    injectedKwh: 5,
    balanceKwh: -1234,
    note: '',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    deletedAt: null,
  },
]

beforeEach(() => {
  callApiMock.mockReset()
  callApiMock.mockImplementation(async (request: ApiRequest) => {
    if (request.action === 'bootstrap') {
      return { units: [unitA, unitB], readings, serverTime: '2026-11-27T00:00:00.000Z' }
    }
    throw new Error(`Ação inesperada: ${request.action}`)
  })
  localStorage.clear()
  localStorage.setItem('solar-view:api-secret', 'segredo-teste')
})

afterEach(() => {
  cleanup()
})

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/historico']}>
        <Routes>
          <Route path="/historico" element={<HistoryPage />} />
          <Route path="/ajustes" element={<p>Tela de ajustes</p>} />
          <Route path="/unidades" element={<p>Tela de unidades</p>} />
          <Route path="/registros" element={<p>Tela de registros</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('tela de histórico', () => {
  it('redireciona para ajustes quando não há segredo', async () => {
    localStorage.removeItem('solar-view:api-secret')
    renderPage()

    expect(await screen.findByText('Tela de ajustes')).toBeInTheDocument()
    expect(callApiMock).not.toHaveBeenCalled()
  })

  it('linka para unidades quando não há UC cadastrada', async () => {
    callApiMock.mockImplementation(async (request: ApiRequest) => {
      if (request.action === 'bootstrap') {
        return { units: [], readings: [], serverTime: '2026-11-27T00:00:00.000Z' }
      }
      throw new Error(`Ação inesperada: ${request.action}`)
    })
    renderPage()

    expect(await screen.findByRole('link', { name: /ir para unidades/i })).toHaveAttribute('href', '/unidades')
  })

  it('linka para registros quando ainda não há registros', async () => {
    callApiMock.mockImplementation(async (request: ApiRequest) => {
      if (request.action === 'bootstrap') {
        return { units: [unitA], readings: [], serverTime: '2026-11-27T00:00:00.000Z' }
      }
      throw new Error(`Ação inesperada: ${request.action}`)
    })
    renderPage()

    expect(await screen.findByRole('link', { name: /ir para registros/i })).toHaveAttribute('href', '/registros')
  })

  it('mostra três gráficos de evolução e a comparação do mês mais recente', async () => {
    renderPage()

    expect(await screen.findByText('Energia consumida')).toBeInTheDocument()
    expect(screen.getByText('Energia injetada')).toBeInTheDocument()
    expect(screen.getByText('Saldo acumulado')).toBeInTheDocument()
    expect(screen.getByTestId('metric-Energia consumida')).toHaveTextContent('12345')
    expect(screen.getByTestId('comparison')).toHaveTextContent('2026-11: UC Alfa=100/200')
    expect(screen.getByLabelText('Unidade')).toHaveValue(unitB.id)
  })

  it('atualiza os gráficos ao trocar unidade e mês', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Energia consumida')

    await user.selectOptions(screen.getByLabelText('Unidade'), unitA.id)
    expect(screen.getByTestId('metric-Energia consumida')).toHaveTextContent('100')

    await user.selectOptions(screen.getByLabelText('Mês da comparação — mês'), '10')
    await user.selectOptions(screen.getByLabelText('Mês da comparação — ano'), '2026')
    expect(screen.getByTestId('comparison')).toHaveTextContent('2026-10: UC Beta=12345/5')
  })
})
