import { ApiClientError } from './errors'

const SECRET_STORAGE_KEY = 'solar-view:api-secret'

export function getAppsScriptUrl(): string {
  const url = import.meta.env.VITE_APPS_SCRIPT_URL
  if (typeof url !== 'string' || url.trim() === '') {
    throw new ApiClientError('CONFIGURATION_ERROR', 'Configure VITE_APPS_SCRIPT_URL no arquivo .env')
  }
  return url.trim()
}

export function getApiSecret(): string {
  return localStorage.getItem(SECRET_STORAGE_KEY) ?? ''
}

export function setApiSecret(secret: string): void {
  const value = secret.trim()
  if (value === '') {
    throw new ApiClientError('CONFIGURATION_ERROR', 'Informe o segredo da API')
  }
  localStorage.setItem(SECRET_STORAGE_KEY, value)
}

export function clearApiSecret(): void {
  localStorage.removeItem(SECRET_STORAGE_KEY)
}
