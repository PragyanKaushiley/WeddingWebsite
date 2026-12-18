import type { Dict } from '@/i18n/translations'

/** Builds a calendar file for both wedding days (all-day, DTEND is exclusive). */
export function downloadIcs(t: Dict) {
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pranjal and Urvashi//Wedding//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:pranjal-urvashi-wedding-20270210@wedding', 'DTSTAMP:20261110T000000Z',
    'DTSTART;VALUE=DATE:20270210', 'DTEND;VALUE=DATE:20270212',
    `SUMMARY:${esc(t.venue.ics.summary)}`,
    `LOCATION:${esc('City Convention Centre, Dehradun Road, Kailashpur, Saharanpur')}`,
    `DESCRIPTION:${esc(t.venue.ics.desc)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ]
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: 'pranjal-urvashi-wedding.ics' })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
