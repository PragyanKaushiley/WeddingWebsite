import { z } from 'zod'

// Messages are translation keys (see form.errors in i18n/translations.ts).
const base = {
  name: z.string().trim().min(2, 'name'),
  contact: z.string().trim().min(3, 'contact'),
}

export const rsvpSchema = z
  .object({
    ...base,
    attending: z.enum(['yes', 'no'], { message: 'attending' }),
    events: z.array(z.string()),
    extra: z.string(),
    extraNames: z.string().max(600).optional(),
    dietary: z.string().max(500).optional(),
    message: z.string().max(1000).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.attending === 'yes' && v.events.length === 0) ctx.addIssue({ code: 'custom', path: ['events'], message: 'events' })
  })

export const travelSchema = z.object({
  ...base,
  arrival: z.string().min(1, 'arrival'),
  arrivalTime: z.string().optional(),
  arrivalPoint: z.string().trim().min(2, 'arrivalPoint'),
  tripNo: z.string().max(40).optional(),
  departure: z.string().optional(),
  transport: z.enum(['flying', 'driving', 'train', 'other']),
  needsPickup: z.boolean(),
  needsDrop: z.boolean(),
  stayNeeds: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
})

export const messageSchema = z.object({
  ...base,
  message: z.string().trim().min(5, 'message').max(2000),
})

export type RsvpValues = z.infer<typeof rsvpSchema>
export type TravelValues = z.infer<typeof travelSchema>
export type MessageValues = z.infer<typeof messageSchema>
