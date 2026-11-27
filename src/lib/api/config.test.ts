import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearApiSecret, getAppsScriptUrl, getApiSecret, setApiSecret } from './config'
import { ApiClientError } from './errors'

afterEach(() => {
  vi.unstubAllEnvs()
  localStorage.clear()
})

describe('configuração da API', () => {
  it('lê e normaliza a URL do ambiente', () => {
    vi.stubEnv('VITE_APPS_SCRIPT_URL', ' https://script.google.com/exec ')
    expect(getAppsScriptUrl()).toBe('https://script.google.com/exec')
  })

  it('rejeita URL vazia', () => {
    vi.stubEnv('VITE_APPS_SCRIPT_URL', '')
    expect(() => getAppsScriptUrl()).toThrow(ApiClientError)
  })

  it('guarda e remove o segredo no navegador', () => {
    setApiSecret(' senha ')
    expect(getApiSecret()).toBe('senha')
    clearApiSecret()
    expect(getApiSecret()).toBe('')
  })

  it('rejeita segredo vazio', () => {
    expect(() => setApiSecret('  ')).toThrow(ApiClientError)
  })
})
