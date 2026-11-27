import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Reading } from '../features/readings/types'
import type { Unit } from '../features/units/types'
import type { ApiRequest } from '../lib/api-contract'
import { ReadingsPage } from './ReadingsPage'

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

const baseReadings: Reading[] = [
  {
    id: '3b4e28ba-2fa1-11d2-883f-0016d3cca427',
    unitId: unitB.id,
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
    unitId: unitA.id,
    month: '2026-10',
    consumedKwh: 12345,
    injectedKwh: 5,
    balanceKwh: -1234,
    note: 'Revisado',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    deletedAt: null,
  },
  {
    id: '5b4e28ba-2fa1-11d2-883f-0016d3cca427',
    unitId: unitA.id,
    month: '2026-09',
    consumedKwh: 999,
    injectedKwh: 999,
    balanceKwh: 999,
    note: '',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
    deletedAt: '2026-10-01T00:00:00.000Z',
  },
]

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    writable: true,
    value(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    writable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    },
  })
})

beforeEach(() => {
  callApiMock.mockReset()
  callApiMock.mockImplementation(async (request: ApiRequest) => {
    if (request.action === 'bootstrap') {
      return { units: [unitA, unitB], readings: baseReadings, serverTime: '2026-11-27T00:00:00.000Z' }
    }
    if (request.action === 'reading.save') {
      const existing = baseReadings.find((reading) => reading.id === request.reading.id)
      return {
        ...request.reading,
        id: request.reading.id ?? 'reading-created',
        createdAt: existing?.createdAt ?? '2026-11-27T00:00:00.000Z',
        updatedAt: '2026-11-27T00:00:00.000Z',
        deletedAt: null,
      }
    }
    if (request.action === 'reading.delete') return { id: request.id }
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
      <MemoryRouter initialEntries={['/registros']}>
        <Routes>
          <Route path="/registros" element={<ReadingsPage />} />
          <Route path="/ajustes" element={<p>Tela de ajustes</p>} />
          <Route path="/unidades" element={<p>Tela de unidades</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('tela de registros', () => {
  it('redireciona para ajustes quando não há segredo', async () => {
    localStorage.removeItem('solar-view:api-secret')
    renderPage()

    expect(await screen.findByText('Tela de ajustes')).toBeInTheDocument()
    expect(callApiMock).not.toHaveBeenCalled()
  })

  it('lista registros ativos do mês mais recente para o mais antigo', async () => {
    renderPage()

    expect(await screen.findByText('Novembro de 2026 · UC Beta')).toBeInTheDocument()
    expect(screen.getByText('Outubro de 2026 · UC Alfa')).toBeInTheDocument()
    expect(screen.queryByText('Setembro de 2026 · UC Alfa')).not.toBeInTheDocument()
    expect(screen.getByText('123,45 kWh')).toBeInTheDocument()
    expect(screen.getByText('0,05 kWh')).toBeInTheDocument()
    expect(
      screen.getByText((_, element) => element?.tagName === 'DD' && element.textContent === 'Atenção: -12,34 kWh'),
    ).toBeInTheDocument()
    expect(screen.getByText('Revisado')).toBeInTheDocument()
  })

  it('avisa e linka para unidades quando não há UC cadastrada', async () => {
    callApiMock.mockImplementation(async (request: ApiRequest) => {
      if (request.action === 'bootstrap') {
        return { units: [], readings: [], serverTime: '2026-11-27T00:00:00.000Z' }
      }
      throw new Error(`Ação inesperada: ${request.action}`)
    })
    renderPage()

    expect(await screen.findByRole('link', { name: /ir para unidades/i })).toHaveAttribute('href', '/unidades')
    expect(screen.getByRole('button', { name: /novo registro/i })).toBeDisabled()
  })

  it('cria um registro convertendo os valores digitados para centésimos', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Novembro de 2026 · UC Beta')

    await user.click(screen.getByRole('button', { name: /novo registro/i }))
    const form = screen.getByRole('region', { name: 'Novo registro' })
    expect(within(form).getByPlaceholderText('Ex.: 126830')).toBeInTheDocument()
    expect(within(form).getByPlaceholderText('Ex.: 5000')).toBeInTheDocument()
    expect(within(form).getByPlaceholderText('Ex.: -1234')).toBeInTheDocument()
    expect(within(form).getByPlaceholderText('Ex.: leitura revisada')).toBeInTheDocument()
    await user.selectOptions(within(form).getByLabelText(/unidade consumidora/i), unitA.id)
    await user.selectOptions(within(form).getByLabelText(/mês de referência — mês/i), '12')
    await user.selectOptions(within(form).getByLabelText(/mês de referência — ano/i), '2026')
    await user.type(within(form).getByLabelText(/energia consumida/i), '12345')
    await user.type(within(form).getByLabelText(/energia injetada/i), '5')
    await user.type(within(form).getByLabelText(/saldo acumulado/i), '-1234')
    await user.type(within(form).getByLabelText(/observação/i), 'Teste')

    expect(within(form).getByLabelText(/energia consumida/i)).toHaveValue('123,45')
    expect(within(form).getByLabelText(/energia injetada/i)).toHaveValue('0,05')
    expect(within(form).getByLabelText(/saldo acumulado/i)).toHaveValue('-12,34')

    await user.click(within(form).getByRole('button', { name: /salvar registro/i }))

    await waitFor(() => {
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
    expect(await screen.findByText('Dezembro de 2026 · UC Alfa')).toBeInTheDocument()
    expect(screen.queryByText('Registro salvo.')).not.toBeInTheDocument()
  })

  it('monta o valor em kWh enquanto o usuário digita', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Novembro de 2026 · UC Beta')

    await user.click(screen.getByRole('button', { name: /novo registro/i }))
    const form = screen.getByRole('region', { name: 'Novo registro' })
    const consumed = within(form).getByLabelText(/energia consumida/i)
    await user.type(consumed, '126830')

    expect(consumed).toHaveValue('1.268,30')
    expect(within(form).getAllByText('kWh').length).toBeGreaterThan(0)
  })

  it('avisa e carrega os valores quando UC e mês já existem', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Novembro de 2026 · UC Beta')

    await user.click(screen.getByRole('button', { name: /novo registro/i }))
    const form = screen.getByRole('region', { name: 'Novo registro' })
    await user.selectOptions(within(form).getByLabelText(/unidade consumidora/i), unitA.id)
    await user.selectOptions(within(form).getByLabelText(/mês de referência — mês/i), '10')
    await user.selectOptions(within(form).getByLabelText(/mês de referência — ano/i), '2026')

    await waitFor(() => {
      expect(form).toHaveTextContent(/já existe registro para esta uc neste mês/i)
    })
    expect(within(form).getByLabelText(/energia consumida/i)).toHaveValue('123,45')
    expect(within(form).getByRole('button', { name: /atualizar registro/i })).toBeInTheDocument()
  })

  it('edita um registro existente mantendo o id', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Novembro de 2026 · UC Beta')

    await user.click(screen.getByRole('button', { name: /editar registro de novembro de 2026/i }))
    const form = screen.getByRole('region', { name: 'Editar registro' })
    const injected = within(form).getByLabelText(/energia injetada/i)
    await user.clear(injected)
    await user.type(injected, '250')
    await user.click(within(form).getByRole('button', { name: /atualizar registro/i }))

    await waitFor(() => {
      expect(callApiMock).toHaveBeenCalledWith({
        action: 'reading.save',
        reading: {
          id: '3b4e28ba-2fa1-11d2-883f-0016d3cca427',
          unitId: unitB.id,
          month: '2026-11',
          consumedKwh: 100,
          injectedKwh: 250,
          balanceKwh: 300,
          note: '',
        },
      })
    })
  })

  it('exclui somente após confirmação no diálogo', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Novembro de 2026 · UC Beta')

    await user.click(screen.getByRole('button', { name: /excluir registro de novembro de 2026/i }))
    expect(screen.getByRole('dialog')).toHaveTextContent(/excluir registro\?/i)
    await user.click(screen.getByRole('button', { name: /^cancelar$/i }))
    expect(callApiMock).not.toHaveBeenCalledWith(expect.objectContaining({ action: 'reading.delete' }))

    await user.click(screen.getByRole('button', { name: /excluir registro de novembro de 2026/i }))
    await user.click(screen.getByRole('button', { name: /^excluir registro$/i }))

    await waitFor(() => {
      expect(callApiMock).toHaveBeenCalledWith({
        action: 'reading.delete',
        id: '3b4e28ba-2fa1-11d2-883f-0016d3cca427',
      })
    })
    await waitFor(() => {
      expect(screen.queryByText('Novembro de 2026 · UC Beta')).not.toBeInTheDocument()
    })
    expect(screen.queryByText(/registro de .* excluído/i)).not.toBeInTheDocument()
  })

  it('filtra por unidade e mês em um bloco separado e permite limpar', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Novembro de 2026 · UC Beta')

    expect(screen.getByRole('heading', { name: 'Buscar registros' })).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Unidade'), unitA.id)
    await user.selectOptions(screen.getByLabelText('Mês — mês'), '10')
    await user.selectOptions(screen.getByLabelText('Mês — ano'), '2026')

    expect(await screen.findByText('Outubro de 2026 · UC Alfa')).toBeInTheDocument()
    expect(screen.queryByText('Novembro de 2026 · UC Beta')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /limpar filtros/i }))
    expect(screen.getByLabelText('Unidade')).toHaveValue('')
    expect(screen.getByLabelText('Mês — mês')).toHaveValue('')
    expect(screen.getByText('Novembro de 2026 · UC Beta')).toBeInTheDocument()
  })
})
