import type { ApiErrorCode } from '../api-contract'

export type ApiClientErrorCode =
  | ApiErrorCode
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE'
  | 'CONFIGURATION_ERROR'
  | 'TIMEOUT'

export class ApiClientError extends Error {
  readonly code: ApiClientErrorCode

  constructor(code: ApiClientErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'ApiClientError'
    this.code = code
    if (cause !== undefined) {
      this.cause = cause
    }
  }
}
