import type { Reading } from '../readings/types'
import type { Unit } from '../units/types'
import type { ComparisonPoint, EvolutionPoint, HistoryMetric } from './types'

const shortMonthFormatter = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
  timeZone: 'UTC',
})

const axisNumberFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
})

export function last12Months(date = new Date()): string[] {
  const months: string[] = []

  for (let offset = 11; offset >= 0; offset -= 1) {
    const target = new Date(Date.UTC(date.getFullYear(), date.getMonth() - offset, 1))
    months.push(`${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}`)
  }

  return months
}

export function formatMonthShort(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const formatted = shortMonthFormatter.format(new Date(Date.UTC(year, monthNumber - 1, 1)))
  return formatted.replace('.', '')
}

export function formatAxisEnergy(cents: number): string {
  return axisNumberFormatter.format(cents / 100)
}

export function buildEvolutionSeries(
  readings: Reading[],
  unitId: string,
  months: string[],
  metric: HistoryMetric,
): EvolutionPoint[] {
  return months.map((month) => {
    const rows = readings.filter((reading) => reading.unitId === unitId && reading.month === month)
    if (rows.length === 0) return { month, label: formatMonthShort(month), value: null }

    if (metric === 'balanceKwh') {
      const latest = rows.reduce((current, reading) => {
        const byUpdate = Date.parse(reading.updatedAt) - Date.parse(current.updatedAt)
        const byCreation = Date.parse(reading.createdAt) - Date.parse(current.createdAt)
        return byUpdate > 0 || (byUpdate === 0 && byCreation > 0) ? reading : current
      })
      return { month, label: formatMonthShort(month), value: latest.balanceKwh }
    }

    const value = rows.reduce((total, reading) => total + reading[metric], 0)
    return { month, label: formatMonthShort(month), value }
  })
}

export function buildComparisonSeries(readings: Reading[], units: Unit[], month: string): ComparisonPoint[] {
  const names = new Map(units.map((unit) => [unit.id, unit.name]))
  const byUnit = new Map<string, ComparisonPoint>()

  readings
    .filter((reading) => reading.month === month && names.has(reading.unitId))
    .forEach((reading) => {
      const point = byUnit.get(reading.unitId) ?? {
        unitId: reading.unitId,
        unitName: names.get(reading.unitId) ?? '',
        consumedKwh: 0,
        injectedKwh: 0,
      }
      point.consumedKwh += reading.consumedKwh
      point.injectedKwh += reading.injectedKwh
      byUnit.set(reading.unitId, point)
    })

  return [...byUnit.values()]
}
