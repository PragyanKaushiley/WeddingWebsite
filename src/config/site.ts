// Single source of truth for wedding details. Placeholders for now; edit freely.
export const site = {
  partnerOne: 'Partner One',
  partnerTwo: 'Partner Two',
  date: new Date('2027-06-12T16:00:00'),
  dateLabel: 'June 12, 2027',
  location: 'City, Country',
  venue: 'Venue Name',
  rsvpDeadline: 'April 1, 2027',
  contactEmail: 'hello@example.com',
}

export const nav = [
  { id: 'home', label: 'Home' },
  { id: 'story', label: 'Our Story' },
  { id: 'details', label: 'Details' },
  { id: 'respond', label: 'RSVP' },
] as const
