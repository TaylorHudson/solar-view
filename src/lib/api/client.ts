import type { ApiDataByAction, ApiRequest, AppAction } from '../api-contract'
import { getApiSecret, getAppsScriptUrl } from './config'
import { ApiClientError } from './errors'
import { responseSchemas } from './schemas'

export const TIMEOUT_MS = 8_000
export const RETRIES = 2

const BACKOFF_MS = 300

export async function callApi<A extends AppAction>(
  request: Extract<ApiRequest, { action: A }>,
): Promise<ApiDataByAction[A]> {
  const url = getAppsScriptUrl()
  const secret = getApiSecret()

  if (secret === '') {
    throw new ApiClientError('UNAUTHORIZED', 'Informe o segredo da API antes de sincronizar')
  }

  const body = JSON.stringify({ ...withMutationId(request), secret })
  const raw = await postWithRetry(url, body)

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch (cause) {
    throw new ApiClientError('INVALID_RESPONSE', 'O Google Apps Script não retornou JSON válido', cause)
  }

  const parsed = responseSchemas[request.action].safeParse(json)
  if (!parsed.success) {
    throw new ApiClientError(
      'INVALID_RESPONSE',
      'O Google Apps Script retornou dados no formato inesperado',
      parsed.error,
    )
  }
  if (!parsed.data.ok) {
    throw new ApiClientError(parsed.data.error.code, parsed.data.error.message)
  }

  return parsed.data.data as ApiDataByAction[A]
}

function withMutationId(request: ApiRequest): ApiRequest {
  if (request.action === 'unit.save' && !request.unit.id) {
    return {
      ...request,
      unit: { ...request.unit, id: crypto.randomUUID() },
    }
  }

  if (request.action === 'reading.save' && !request.reading.id) {
    return {
      ...request,
      reading: { ...request.reading, id: crypto.randomUUID() },
    }
  }

  return request
}

async function postWithRetry(url: string, body: string): Promise<string> {
  let lastError: unknown

  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    if (attempt > 0) {
      await delay(BACKOFF_MS * 2 ** (attempt - 1))
    }

    try {
      return await postOnce(url, body)
    } catch (error) {
      lastError = error
      if (!isRetryable(error)) {
        throw error
      }
    }
  }

  throw lastError
}

async function postOnce(url: string, body: string): Promise<string> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      redirect: 'follow',
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new ApiClientError(
        'SERVER_ERROR',
        `Falha HTTP ${response.status} ao consultar o Google Apps Script`,
      )
    }

    return await response.text()
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiClientError('TIMEOUT', 'Tempo limite ao consultar o Google Apps Script', error)
    }
    if (error instanceof TypeError) {
      throw new ApiClientError('NETWORK_ERROR', 'Não foi possível conectar ao Google Apps Script', error)
    }
    throw error
  } finally {
    clearTimeout(timer)
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}

function isRetryable(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return false
  return error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT' || error.code === 'SERVER_ERROR'
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
