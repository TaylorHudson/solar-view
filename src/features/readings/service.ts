import type { Unit } from '../units/types'
import { callApi } from '../../lib/api/client'
import type { Reading, ReadingSaveInput } from './types'

export function currentMonth(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${date.getFullYear()}-${month}`
}

export function availableYears(readings: Reading[] = []): number[] {
  const currentYear = new Date().getFullYear()
  const years = readings
    .map((reading) => Number(reading.month.slice(0, 4)))
    .filter((year) => Number.isFinite(year))
  const firstYear = years.length === 0 ? currentYear : Math.min(...years, currentYear)
  const lastYear = years.length === 0 ? currentYear : Math.max(...years, currentYear)
  const result: number[] = []

  for (let year = firstYear; year <= lastYear + 1; year += 1) result.push(year)
  return result
}

export function latestReadingMonth(readings: Reading[]): string {
  return readings.reduce(
    (latest, reading) => (reading.month > latest ? reading.month : latest),
    '',
  )
}

export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1, 1))
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export function sortReadingsByRecent(readings: Reading[], units: Unit[] = []): Reading[] {
  const names = new Map(units.map((unit) => [unit.id, unit.name]))

  return [...readings].sort((left, right) => {
    if (left.month !== right.month) return right.month.localeCompare(left.month)
    const leftName = names.get(left.unitId) ?? left.unitId
    const rightName = names.get(right.unitId) ?? right.unitId
    return leftName.localeCompare(rightName, 'pt-BR')
  })
}

export async function fetchReadings(): Promise<Reading[]> {
  const data = await callApi({ action: 'bootstrap' })
  return sortReadingsByRecent(data.readings.filter((reading) => reading.deletedAt === null))
}

export async function saveReading(input: ReadingSaveInput): Promise<Reading> {
  return callApi({ action: 'reading.save', reading: input })
}

export async function deleteReading(id: string): Promise<string> {
  await callApi({ action: 'reading.delete', id })
  return id
}
