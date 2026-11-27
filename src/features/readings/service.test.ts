import { describe, expect, it } from 'vitest'
import { currentMonth, formatMonth, sortReadingsByRecent } from './service'
import type { Reading } from './types'

function reading(id: string, unitId: string, month: string): Reading {
  return {
    id,
    unitId,
    month,
    consumedKwh: 0,
    injectedKwh: 0,
    balanceKwh: 0,
    note: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
  }
}

describe('serviço de registros', () => {
  it('retorna o mês atual no formato YYYY-MM', () => {
    expect(currentMonth(new Date(2026, 10, 27))).toBe('2026-11')
    expect(currentMonth(new Date(2026, 0, 5))).toBe('2026-01')
  })

  it('formata o mês em pt-BR', () => {
    expect(formatMonth('2026-11')).toBe('Novembro de 2026')
  })

  it('ordena por mês decrescente e por nome da unidade em empate', () => {
    const units = [
      { id: 'u-a', pdfId: 'PDF-A', name: 'UC Alfa', createdAt: '', updatedAt: '', deletedAt: null },
      { id: 'u-b', pdfId: 'PDF-B', name: 'UC Beta', createdAt: '', updatedAt: '', deletedAt: null },
    ]
    const readings = [reading('r-1', 'u-b', '2026-10'), reading('r-2', 'u-a', '2026-10'), reading('r-3', 'u-a', '2026-11')]

    expect(sortReadingsByRecent(readings, units).map((item) => item.id)).toEqual(['r-3', 'r-2', 'r-1'])
  })
})
