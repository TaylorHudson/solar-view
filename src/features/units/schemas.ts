import { z } from 'zod'

export const unitNameSchema = z
  .string()
  .trim()
  .min(1, 'Informe o nome da unidade')
  .max(80, 'Use até 80 caracteres')

export const unitPdfIdSchema = z
  .string()
  .trim()
  .min(1, 'Informe o ID do PDF')
  .max(40, 'Use até 40 caracteres')

export const unitCreateSchema = z.object({
  name: unitNameSchema,
  pdfId: unitPdfIdSchema,
})

export const unitUpdateSchema = z.object({
  name: unitNameSchema,
})
