import { z } from 'zod'

const apiErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'CONFLICT',
  'UNAUTHORIZED',
  'SERVER_ERROR',
])

const isoDateSchema = z.string().datetime()
const centsSchema = z.number().int().min(-999999).max(999999)
const monthSchema = z.preprocess((value) => {
  if (typeof value !== 'string') return value
  const match = value.match(/^(\d{4})-(\d{2})(?:-|$)/)
  return match ? `${match[1]}-${match[2]}` : value
}, z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/))

const unitSchema = z.object({
  id: z.uuid(),
  pdfId: z.coerce.string().min(1).max(40),
  name: z.string().min(1).max(80),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: isoDateSchema.nullable(),
})

const readingSchema = z.object({
  id: z.uuid(),
  unitId: z.uuid(),
  month: monthSchema,
  consumedKwh: centsSchema.nonnegative(),
  injectedKwh: centsSchema.nonnegative(),
  balanceKwh: centsSchema,
  note: z.string().max(500),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: isoDateSchema.nullable(),
})

const bootstrapDataSchema = z.object({
  units: z.array(unitSchema),
  readings: z.array(readingSchema),
  serverTime: isoDateSchema,
})

const apiResultSchema = <T extends z.ZodType>(data: T) =>
  z.discriminatedUnion('ok', [
    z.object({ ok: z.literal(true), data }),
    z.object({
      ok: z.literal(false),
      error: z.object({ code: apiErrorCodeSchema, message: z.string().min(1) }),
    }),
  ])

export const responseSchemas = {
  bootstrap: apiResultSchema(bootstrapDataSchema),
  'unit.save': apiResultSchema(unitSchema),
  'unit.delete': apiResultSchema(z.object({ id: z.uuid() })),
  'reading.save': apiResultSchema(readingSchema),
  'reading.delete': apiResultSchema(z.object({ id: z.uuid() })),
}
