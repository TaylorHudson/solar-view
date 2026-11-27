import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { callApi, RETRIES, TIMEOUT_MS } from './client'
import { setApiSecret } from './config'

const url = 'https://script.google.com/macros/s/test/exec'

const unit = {
  id: '1b4e28ba-2fa1-11d2-883f-0016d3cca427',
  pdfId: 'UC-1',
  name: 'Fazenda Norte',
  createdAt: '2026-11-27T12:00:00.000Z',
  updatedAt: '2026-11-27T12:00:00.000Z',
  deletedAt: null,
}

const bootstrapData = {
  units: [unit],
  readings: [],
  serverTime: '2026-11-27T12:00:00.000Z',
}

function fakeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as Response
}

beforeEach(() => {
  vi.stubEnv('VITE_APPS_SCRIPT_URL', url)
  setApiSecret('segredo')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  localStorage.clear()
})

describe('cliente da API', () => {
  it('envia POST simples com URL, segredo no corpo e valida a resposta', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(fakeResponse({ ok: true, data: bootstrapData }))
    vi.stubGlobal('fetch', fetchMock)

    const data = await callApi({ action: 'bootstrap' })

    expect(data).toEqual(bootstrapData)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [target, init] = fetchMock.mock.calls[0]
    expect(target).toBe(url)
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'Content-Type': 'text/plain;charset=utf-8' })
    expect(JSON.parse(String(init?.body))).toMatchObject({ action: 'bootstrap', secret: 'segredo' })
  })

  it('rejeita resposta com formato inesperado', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(fakeResponse({ ok: true, data: { units: 'inválido' } })),
    )

    await expect(callApi({ action: 'bootstrap' })).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
  })

  it('propaga erro de negócio sem repetir a chamada', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      fakeResponse({ ok: false, error: { code: 'CONFLICT', message: 'UC já existe' } }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await expect(callApi({ action: 'bootstrap' })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'UC já existe',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('repete falha HTTP 503 até obter sucesso', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(fakeResponse({}, 503))
      .mockResolvedValueOnce(fakeResponse({ ok: true, data: bootstrapData }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(callApi({ action: 'bootstrap' })).resolves.toEqual(bootstrapData)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('gera id estável para mutações antes do envio', async () => {
    const id = 'a1b2c3d4-5e6f-4a8b-9c0d-1e2f3a4b5c6d'
    vi.stubGlobal('crypto', { randomUUID: () => id })
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(fakeResponse({ ok: true, data: unit }))
    vi.stubGlobal('fetch', fetchMock)

    await callApi({ action: 'unit.save', unit: { name: 'Fazenda Norte', pdfId: 'UC-1' } })

    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body))
    expect(body.unit.id).toBe(id)
  })

  it('aborta e repete após o tempo limite de 8 segundos', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn<typeof fetch>((_target, init) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const error = new Error('abort')
          error.name = 'AbortError'
          reject(error)
        })
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const result = callApi({ action: 'bootstrap' })
    const assertion = expect(result).rejects.toMatchObject({ code: 'TIMEOUT' })
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS * (RETRIES + 1) + 1_000)
    await assertion

    expect(fetchMock).toHaveBeenCalledTimes(RETRIES + 1)
  })
})
