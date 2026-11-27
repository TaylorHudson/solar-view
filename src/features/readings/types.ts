export interface Reading {
  id: string
  unitId: string
  month: string
  consumedKwh: number
  injectedKwh: number
  balanceKwh: number
  note: string
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface ReadingInput {
  unitId: string
  month: string
  consumedKwh: number
  injectedKwh: number
  balanceKwh: number
  note: string
}

export interface ReadingSaveInput extends ReadingInput {
  id?: string
}
