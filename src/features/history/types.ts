export type HistoryMetric = 'consumedKwh' | 'injectedKwh' | 'balanceKwh'

export interface EvolutionPoint {
  month: string
  label: string
  value: number | null
}

export interface ComparisonPoint {
  unitId: string
  unitName: string
  consumedKwh: number
  injectedKwh: number
}
