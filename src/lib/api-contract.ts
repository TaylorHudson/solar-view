import type { Reading, ReadingSaveInput } from '../features/readings/types'
import type { Unit, UnitCreateInput } from '../features/units/types'

export type AppAction = 'bootstrap' | 'unit.save' | 'unit.delete' | 'reading.save' | 'reading.delete'

export interface BootstrapData {
  units: Unit[]
  readings: Reading[]
  serverTime: string
}

export interface UnitSaveInput extends UnitCreateInput {
  id?: string
}

export interface ApiDataByAction {
  bootstrap: BootstrapData
  'unit.save': Unit
  'unit.delete': { id: string }
  'reading.save': Reading
  'reading.delete': { id: string }
}

export type ApiRequest =
  | { action: 'bootstrap' }
  | { action: 'unit.save'; unit: UnitSaveInput }
  | { action: 'unit.delete'; id: string }
  | { action: 'reading.save'; reading: ReadingSaveInput }
  | { action: 'reading.delete'; id: string }

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNAUTHORIZED'
  | 'SERVER_ERROR'

export interface ApiError {
  code: ApiErrorCode
  message: string
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError }

export type ApiResponse<A extends AppAction> = ApiResult<ApiDataByAction[A]>
