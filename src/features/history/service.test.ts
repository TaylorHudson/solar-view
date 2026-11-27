import { describe, expect, it } from 'vitest'
import type { Reading } from '../readings/types'
import type { Unit } from '../units/types'
import { buildComparisonSeries, buildEvolutionSeries, formatMonthShort, last12Months } from './service'

function reading(overrides: Partial<Reading>): Reading {
  return {
    id: 'r-1',
    unitId: 'u-1',
    month: '2026-11',
    consumedKwh: 100,
    injectedKwh: 200,
    balanceKwh: 300,
    note: '',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

function unit(id: string, name: string): Unit {
  return {
    id,
    pdfId: id,
    name,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  }
}

describe('serviço do histórico', () => {
  it('monta os últimos 12 meses terminando no mês atual', () => {
    const months = last12Months(new Date(2026, 10, 27))

    expect(months).toHaveLength(12)
    expect(months[0]).toBe('2025-12')
    expect(months[11]).toBe('2026-11')
  })

  it('abrevia o mês em pt-BR', () => {
    expect(formatMonthShort('2026-11')).toBe('nov')
  })

  it('soma consumo e injeção, mas usa o último saldo informado', () => {
    const readings = [
      reading({ id: 'r-1', consumedKwh: 100, injectedKwh: 200, balanceKwh: 300 }),
      reading({
        id: 'r-2',
        consumedKwh: 50,
        injectedKwh: 25,
        balanceKwh: 275,
        createdAt: '2026-11-02T00:00:00.000Z',
        updatedAt: '2026-11-02T00:00:00.000Z',
      }),
    ]

    expect(buildEvolutionSeries(readings, 'u-1', ['2026-10', '2026-11'], 'consumedKwh')).toEqual([
      { month: '2026-10', label: 'out', value: null },
      { month: '2026-11', label: 'nov', value: 150 },
    ])
    expect(buildEvolutionSeries(readings, 'u-1', ['2026-11'], 'balanceKwh')[0]?.value).toBe(275)
  })

  it('compara consumo e injeção por unidade no mês escolhido', () => {
    const readings = [
      reading({ id: 'r-1', unitId: 'u-1', consumedKwh: 100, injectedKwh: 200 }),
      reading({ id: 'r-2', unitId: 'u-1', consumedKwh: 50, injectedKwh: 25 }),
      reading({ id: 'r-3', unitId: 'u-2', consumedKwh: 80, injectedKwh: 40 }),
      reading({ id: 'r-4', unitId: 'u-removida', consumedKwh: 999, injectedKwh: 999 }),
    ]
    const units = [unit('u-1', 'UC Alfa'), unit('u-2', 'UC Beta')]

    expect(buildComparisonSeries(readings, units, '2026-11')).toEqual([
      { unitId: 'u-1', unitName: 'UC Alfa', consumedKwh: 150, injectedKwh: 225 },
      { unitId: 'u-2', unitName: 'UC Beta', consumedKwh: 80, injectedKwh: 40 },
    ])
  })
})
