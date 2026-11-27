import { describe, expect, it } from 'vitest'
import { unitCreateSchema, unitUpdateSchema } from './schemas'

describe('unitCreateSchema', () => {
  it('aceita e normaliza nome e ID do PDF', () => {
    const result = unitCreateSchema.parse({ name: '  Fazenda Norte  ', pdfId: ' UC-123 ' })
    expect(result).toEqual({ name: 'Fazenda Norte', pdfId: 'UC-123' })
  })

  it('rejeita campos vazios', () => {
    expect(unitCreateSchema.safeParse({ name: '', pdfId: 'UC-1' }).success).toBe(false)
    expect(unitCreateSchema.safeParse({ name: 'Nome', pdfId: '' }).success).toBe(false)
  })
})

describe('unitUpdateSchema', () => {
  it('valida apenas o nome editável', () => {
    expect(unitUpdateSchema.parse({ name: '  Fazenda Sul ' })).toEqual({ name: 'Fazenda Sul' })
    expect(unitUpdateSchema.safeParse({ name: '' }).success).toBe(false)
  })
})
