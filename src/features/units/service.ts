import type { UnitSaveInput } from '../../lib/api-contract'
import { callApi } from '../../lib/api/client'
import type { Unit } from './types'

export function sortUnitsByRecent(units: Unit[]): Unit[] {
  return [...units].sort((left, right) => {
    const byCreatedAt = Date.parse(right.createdAt) - Date.parse(left.createdAt)
    if (byCreatedAt !== 0) return byCreatedAt
    return left.name.localeCompare(right.name, 'pt-BR')
  })
}

export async function fetchUnits(): Promise<Unit[]> {
  const data = await callApi({ action: 'bootstrap' })
  return sortUnitsByRecent(data.units.filter((unit) => unit.deletedAt === null))
}

export async function saveUnit(input: UnitSaveInput): Promise<Unit> {
  return callApi({ action: 'unit.save', unit: input })
}

export async function deleteUnit(id: string): Promise<string> {
  await callApi({ action: 'unit.delete', id })
  return id
}
