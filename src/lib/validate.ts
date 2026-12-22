/** RSVP field checks. */

export const MAX_GUESTS = 50

export type NameProblem = 'missing' | 'invalid' | null

/** Letters in any script, with spaces, dots, apostrophes and hyphens. At least two letters. */
export function nameProblem(value: string): NameProblem {
  const name = value.trim()
  if (!name) return 'missing'
  if (!/^[\p{L}\p{M} .'’-]+$/u.test(name) || (name.match(/\p{L}/gu)?.length ?? 0) < 2) return 'invalid'
  return null
}

/**
 * Returns the number in one standard form (+919876543210), or null if it is not a real-looking number.
 * Without a country code it must be an Indian mobile number; other countries need the leading +.
 */
export function normalisePhone(value: string): string | null {
  const text = value.trim()
  if (!/^\+?[\d\s().-]+$/.test(text)) return null
  let digits = text.replace(/\D/g, '')
  const international = text.startsWith('+') || digits.startsWith('00')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (international && !digits.startsWith('91')) return /^[1-9]\d{7,14}$/.test(digits) ? '+' + digits : null
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2)
  else if (international) return null
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  // Ten digits starting 6 to 9, and not one digit repeated.
  return /^[6-9]\d{9}$/.test(digits) && !/^(\d)\1{9}$/.test(digits) ? '+91' + digits : null
}

/** A whole number from 1 to MAX_GUESTS, or 0 if the text is not one. */
export function guestTotal(value: string): number {
  const n = /^\d+$/.test(value.trim()) ? Number(value) : 0
  return n >= 1 && n <= MAX_GUESTS ? n : 0
}
