import { describe, expect, it } from 'vitest'
import {
  centsToEnergyInput,
  energyInputToCents,
  formatEnergy,
  formatEnergyInput,
  sanitizeEnergyInput,
} from './energy'

describe('sanitizeEnergyInput', () => {
  it('mantém apenas dígitos e limita a 6', () => {
    expect(sanitizeEnergyInput('abc12.345,6789')).toBe('123456')
  })

  it('remove zeros à esquerda', () => {
    expect(sanitizeEnergyInput('000123')).toBe('123')
  })

  it('ignora sinal de menos por padrão', () => {
    expect(sanitizeEnergyInput('-123')).toBe('123')
  })

  it('aceita sinal de menos no saldo', () => {
    expect(sanitizeEnergyInput('-123', true)).toBe('-123')
  })

  it('descarta o sinal quando não há dígitos', () => {
    expect(sanitizeEnergyInput('-', true)).toBe('')
  })
})

describe('conversão e formatação de kWh', () => {
  it('converte 12345 para 123,45 kWh', () => {
    expect(energyInputToCents('12345')).toBe(12345)
    expect(formatEnergy(12345)).toBe('123,45 kWh')
  })

  it('interpreta 5 como 0,05 kWh', () => {
    expect(formatEnergy(energyInputToCents('5'))).toBe('0,05 kWh')
  })

  it('aceita saldo negativo', () => {
    expect(energyInputToCents('-12345')).toBe(-12345)
    expect(formatEnergy(-12345)).toBe('-123,45 kWh')
  })

  it('formata milhar e zero', () => {
    expect(formatEnergy(1234567)).toBe('12.345,67 kWh')
    expect(formatEnergy(0)).toBe('0,00 kWh')
  })

  it('gera a entrada a partir dos centésimos', () => {
    expect(centsToEnergyInput(12345)).toBe('12345')
    expect(centsToEnergyInput(-5)).toBe('-5')
  })

  it('monta o valor formatado enquanto o usuário digita', () => {
    expect(formatEnergyInput('126830')).toBe('1.268,30')
    expect(formatEnergyInput('214')).toBe('2,14')
    expect(formatEnergyInput('-1234')).toBe('-12,34')
    expect(formatEnergyInput('-')).toBe('-')
    expect(formatEnergyInput('')).toBe('')
  })

  it('rejeita valores não inteiros ou grandes demais', () => {
    expect(() => formatEnergy(1.5)).toThrow(RangeError)
    expect(() => centsToEnergyInput(1_000_000)).toThrow(RangeError)
  })
})
