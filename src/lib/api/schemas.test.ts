import { describe, expect, it } from 'vitest'
import { responseSchemas } from './schemas'

const isoDate = '2026-11-27T19:32:29.379Z'
const unitId = '9a2f7638-1543-4613-bbed-20dfd41fc7e8'
const readingId = 'e9c7b079-4014-4c70-aabb-1d9b1e7f2441'

describe('responseSchemas', () => {
  it('converte pdfId numérico da planilha para string', () => {
    const result = responseSchemas.bootstrap.parse({
      ok: true,
      data: {
        units: [
          {
            id: unitId,
            pdfId: 5892663014,
            name: 'UC Taylor',
            createdAt: isoDate,
            updatedAt: isoDate,
            deletedAt: null,
          },
        ],
        readings: [],
        serverTime: isoDate,
      },
    })

    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.units[0]?.pdfId).toBe('5892663014')
  })

  it('converte mês ISO da planilha para YYYY-MM', () => {
    const result = responseSchemas.bootstrap.parse({
      ok: true,
      data: {
        units: [],
        readings: [
          {
            id: readingId,
            unitId,
            month: '2026-11-01T03:00:00.000Z',
            consumedKwh: 21400,
            injectedKwh: 0,
            balanceKwh: 17400,
            note: '',
            createdAt: isoDate,
            updatedAt: isoDate,
            deletedAt: null,
          },
        ],
        serverTime: isoDate,
      },
    })

    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.readings[0]?.month).toBe('2026-11')
  })
})
