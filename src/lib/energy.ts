export const MAX_ENERGY_DIGITS = 6

const formatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function sanitizeEnergyInput(raw: string, allowNegative = false): string {
  const negative = allowNegative && raw.trimStart().startsWith('-')
  const digits = raw
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, MAX_ENERGY_DIGITS)

  if (digits === '') return ''
  return negative ? `-${digits}` : digits
}

export function energyInputToCents(input: string): number {
  const value = input.trim()
  if (value === '') return 0

  const negative = value.startsWith('-')
  const digits = value.replace(/\D/g, '')
  if (digits === '') return 0

  const cents = Number(digits)
  return negative ? -cents : cents
}

export function centsToEnergyInput(cents: number): string {
  assertCents(cents)

  const digits = Math.abs(cents).toString()
  if (digits.length > MAX_ENERGY_DIGITS) {
    throw new RangeError(`Valor excede ${MAX_ENERGY_DIGITS} dígitos`)
  }

  return cents < 0 ? `-${digits}` : digits
}

export function formatEnergyInput(input: string): string {
  const value = input.trim()
  if (value === '' || value === '-') return value
  return formatCents(energyInputToCents(value))
}

export function formatEnergy(cents: number): string {
  return `${formatCents(cents)} kWh`
}

function formatCents(cents: number): string {
  assertCents(cents)
  return formatter.format(cents / 100)
}

function assertCents(cents: number): void {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError('Valor de energia deve ser inteiro em centésimos de kWh')
  }
}
