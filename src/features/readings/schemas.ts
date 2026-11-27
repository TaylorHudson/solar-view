import { z } from 'zod'
import { energyInputToCents, MAX_ENERGY_DIGITS } from '../../lib/energy'

const energyInputSchema = z
  .string()
  .regex(new RegExp(`^-?\\d{1,${MAX_ENERGY_DIGITS}}$`), 'Digite até 6 números, sem vírgula ou ponto')
  .transform(energyInputToCents)

export const readingSchema = z.object({
  unitId: z.uuid('Selecione uma unidade'),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Informe o mês no formato YYYY-MM'),
  consumedKwh: energyInputSchema.refine((value) => value >= 0, 'Energia consumida não pode ser negativa'),
  injectedKwh: energyInputSchema.refine((value) => value >= 0, 'Energia injetada não pode ser negativa'),
  balanceKwh: energyInputSchema,
  note: z.string().trim().max(500, 'Use até 500 caracteres'),
})
