import { z } from 'zod'

const base = {
  name: z.string().trim().min(2, 'Please enter your name'),
  email: z.string().trim().email('Please enter a valid email'),
}

export const rsvpSchema = z.object({
  ...base,
  attending: z.enum(['yes', 'no'], { message: 'Please let us know' }),
  guests: z.string(),
  dietary: z.string().max(500).optional(),
  message: z.string().max(1000).optional(),
})

export const travelSchema = z.object({
  ...base,
  arrival: z.string().min(1, 'Please add an arrival date'),
  departure: z.string().optional(),
  transport: z.enum(['flying', 'driving', 'train', 'other']),
  needsStay: z.boolean(),
  needsRide: z.boolean(),
  notes: z.string().max(1000).optional(),
})

export const messageSchema = z.object({
  ...base,
  message: z.string().trim().min(5, 'Please write a short message').max(2000),
})

export type RsvpValues = z.infer<typeof rsvpSchema>
export type TravelValues = z.infer<typeof travelSchema>
export type MessageValues = z.infer<typeof messageSchema>
