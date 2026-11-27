import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApiRequest } from '../lib/api-contract'
import type { Unit } from '../features/units/types'
import { UnitsPage } from './UnitsPage'

const { callApiMock } = vi.hoisted(() => ({ callApiMock: vi.fn() }))
vi.mock('../lib/api/client', () => ({ callApi: callApiMock }))

const baseUnits: Unit[] = [
  {
    id: 'unit-old',
    pdfId: 'PDF-1',
    name: 'UC Antiga',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  },
  {
    id: 'unit-new',
    pdfId: 'PDF-2',
    name: 'UC Nova',
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
    deletedAt: null,
  },
  {
    id: 'unit-deleted',
    pdfId: 'PDF-3',
    name: 'UC Excluída',
    createdAt: '2026-02-01T00:00:00.000Z',
    updatedAt: '2026-02-01T00:00:00.000Z',
    deletedAt: '2026-02-02T00:00:00.000Z',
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
      return { units: baseUnits, readings: [], serverTime: '2026-04-01T00:00:00.000Z' }
    }
    if (request.action === 'unit.save') {
      const existing = baseUnits.find((unit) => unit.id === request.unit.id)
      return {
        id: request.unit.id ?? 'unit-created',
        pdfId: request.unit.pdfId,
        name: request.unit.name,
        createdAt: existing?.createdAt ?? '2026-04-01T00:00:00.000Z',
        updatedAt: '2026-04-01T00:00:00.000Z',
        deletedAt: null,
      }
    }
    if (request.action === 'unit.delete') {
      return { id: request.id }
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
      <MemoryRouter initialEntries={['/unidades']}>
        <Routes>
          <Route path="/unidades" element={<UnitsPage />} />
          <Route path="/ajustes" element={<p>Tela de ajustes</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('tela de unidades', () => {
  it('redireciona para ajustes quando não há segredo', async () => {
    localStorage.removeItem('solar-view:api-secret')
    renderPage()

    expect(await screen.findByText('Tela de ajustes')).toBeInTheDocument()
    expect(callApiMock).not.toHaveBeenCalled()
  })

  it('lista unidades ativas da mais recente para a mais antiga', async () => {
    renderPage()

    expect(await screen.findByText('UC Nova')).toBeInTheDocument()
    expect(screen.getByText('UC Antiga')).toBeInTheDocument()
    expect(screen.queryByText('UC Excluída')).not.toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'UC Nova',
      'UC Antiga',
    ])
  })

  it('cria uma unidade pelo formulário', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('UC Nova')

    await user.click(screen.getByRole('button', { name: /nova unidade/i }))
    expect(screen.getByPlaceholderText('Ex.: UC João')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Ex.: 5892663014')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/nome da unidade/i), 'UC Criada')
    await user.type(screen.getByLabelText(/id do pdf/i), 'PDF-4')
    await user.click(screen.getByRole('button', { name: /salvar unidade/i }))

    expect(await screen.findByText('UC Criada')).toBeInTheDocument()
    expect(callApiMock).toHaveBeenCalledWith({
      action: 'unit.save',
      unit: { name: 'UC Criada', pdfId: 'PDF-4' },
    })
    expect(screen.queryByText(/unidade .* salva/i)).not.toBeInTheDocument()
  })

  it('edita o nome mantendo o ID do PDF', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('UC Nova')

    await user.click(screen.getByRole('button', { name: /editar uc antiga/i }))
    const nameInput = screen.getByLabelText(/nome da unidade/i)
    expect(nameInput).toHaveAttribute('placeholder', 'Ex.: UC João')
    await user.clear(nameInput)
    await user.type(nameInput, 'UC Renomeada')
    await user.click(screen.getByRole('button', { name: /salvar alterações/i }))

    expect(await screen.findByText('UC Renomeada')).toBeInTheDocument()
    expect(callApiMock).toHaveBeenCalledWith({
      action: 'unit.save',
      unit: { id: 'unit-old', name: 'UC Renomeada', pdfId: 'PDF-1' },
    })
  })

  it('exclui somente após confirmação no diálogo', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('UC Nova')

    await user.click(screen.getByRole('button', { name: /excluir uc nova/i }))
    expect(screen.getByRole('dialog')).toHaveTextContent(/excluir unidade\?/i)

    await user.click(screen.getByRole('button', { name: /^cancelar$/i }))
    expect(callApiMock).not.toHaveBeenCalledWith(expect.objectContaining({ action: 'unit.delete' }))

    await user.click(screen.getByRole('button', { name: /excluir uc nova/i }))
    await user.click(screen.getByRole('button', { name: /^excluir unidade$/i }))

    await waitFor(() => {
      expect(callApiMock).toHaveBeenCalledWith({ action: 'unit.delete', id: 'unit-new' })
    })
    await waitFor(() => {
      expect(screen.queryByText('UC Nova')).not.toBeInTheDocument()
    })
    expect(screen.queryByText(/unidade .* excluída/i)).not.toBeInTheDocument()
  })
})
