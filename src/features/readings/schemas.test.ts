import { describe, expect, it } from 'vitest'
import { readingSchema } from './schemas'

const unitId = '1b4e28ba-2fa1-11d2-883f-0016d3cca427'

const validReading = {
  unitId,
  month: '2026-11',
  consumedKwh: '12345',
  injectedKwh: '5',
  balanceKwh: '-1234',
  note: '  Revisado  ',
}

describe('readingSchema', () => {
  it('converte valores digitados para centésimos', () => {
    expect(readingSchema.parse(validReading)).toEqual({
      ...validReading,
      consumedKwh: 12345,
      injectedKwh: 5,
      balanceKwh: -1234,
      note: 'Revisado',
    })
  })

  it('rejeita mês inválido', () => {
    expect(readingSchema.safeParse({ ...validReading, month: '2026-13' }).success).toBe(false)
  })

  it('rejeita mais de 6 dígitos', () => {
    expect(readingSchema.safeParse({ ...validReading, consumedKwh: '1234567' }).success).toBe(false)
  })

  it('rejeita consumo negativo, mas aceita saldo negativo', () => {
    expect(readingSchema.safeParse({ ...validReading, consumedKwh: '-1' }).success).toBe(false)
    expect(readingSchema.safeParse({ ...validReading, injectedKwh: '-1' }).success).toBe(false)
    expect(readingSchema.safeParse({ ...validReading, balanceKwh: '-1' }).success).toBe(true)
  })

  it('aceita valores zero', () => {
    const result = readingSchema.parse({
      ...validReading,
      consumedKwh: '0',
      injectedKwh: '0',
      balanceKwh: '0',
    })
    expect(result.consumedKwh).toBe(0)
    expect(result.injectedKwh).toBe(0)
    expect(result.balanceKwh).toBe(0)
  })

  it('rejeita unidade inválida', () => {
    expect(readingSchema.safeParse({ ...validReading, unitId: 'uc-1' }).success).toBe(false)
  })
})
