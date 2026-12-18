import type { EventId } from '@/i18n/translations'

/** TEST MODE: forms don't send anything; each button click alternates a success / error toast. Set false to go live. */
export const DEMO_SUBMIT = true

export const site = {
  // First celebration: Sagai, evening of 10 Feb 2027 (IST).
  date: new Date('2027-02-10T18:00:00+05:30'),
  mapsUrl: 'https://maps.app.goo.gl/YwFnbME9Dq5v9kdW9',
  venueUrl: 'https://www.cityconventioncentre.in/',
}

export const eventDays: { day: 1 | 2; ids: EventId[] }[] = [
  { day: 1, ids: ['sagai', 'cocktail'] },
  { day: 2, ids: ['haldi', 'mandha', 'varmala', 'pheras'] },
]
export const allEvents: EventId[] = eventDays.flatMap((d) => d.ids)
