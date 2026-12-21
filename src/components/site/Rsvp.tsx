import { useRef, useState, type FormEvent } from 'react'
import { useContent } from '@/content/ContentProvider'
import { PaintedSection } from './PaintedSection'

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

export function Rsvp() {
  const c = useContent().rsvp
  const l = c.labels
  const [name, setName] = useState('')
  const [attendance, setAttendance] = useState('')
  const [partyType, setPartyType] = useState('')
  const [guestCount, setGuestCount] = useState('1')
  const [guestNames, setGuestNames] = useState<string[]>([])
  const [validCount, setValidCount] = useState(1)
  const [result, setResult] = useState<{ text: string; draft: string } | null>(null)
  const countInput = useRef<HTMLInputElement>(null)

  const attending = attendance === 'yes'
  const withGuests = attending && partyType === 'with-guests'
  const whatsapp = 'https://wa.me/' + c.whatsapp.number

  /** Also escape ! ' ( ) *, as the original's hand-written reply link did. */
  const encodeStrict = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase())

  /** Reject names that are only spaces, as the original form did. */
  const checkName = (input: HTMLInputElement) => input.setCustomValidity(input.value && !input.value.trim() ? l.nameError : '')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const who = name.trim()
    const party = [who, ...(withGuests ? guestNames.slice(0, validCount).map((n) => n.trim()) : [])]
    const count = party.length
    const greeting = fill(c.messages.greeting, { name: who })
    const message =
      attendance === 'no'
        ? c.messages.declined
        : (count === 1 ? c.messages.singular : c.messages.plural) + '\n' + count + ' ' + (count === 1 ? c.messages.guestSingular : c.messages.guestPlural) + ' attending — ' + party.join(', ') + '.'
    setResult({ text: c.messages.result, draft: greeting + ' ' + message })
    window.open(whatsapp + '?text=' + encodeURIComponent(greeting + '\n\n' + message), '_blank', 'noopener,noreferrer')
  }

  return (
    <PaintedSection className="rsvp" id="rsvp" aria-labelledby="rsvp-title">
      <div className="wrap rsvp-inner">
        <div className="rsvp-copy reveal">
          <svg className="bloom" aria-hidden="true"><use href="#lotus" /></svg>
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 id="rsvp-title">{c.title}<br /> <em>{c.titleAccent}</em></h2>
          <p>{c.body}</p>
          <div className="signature">{c.signature[0]}<br />{c.signature[1]}</div>
        </div>
        <div className="rsvp-card">
          <p className="rsvp-note" id="rsvp-note">{c.note}<strong>{c.noteStrong}</strong>{c.noteEnd}</p>
          <form autoComplete="off" method="post" aria-describedby="rsvp-note" onSubmit={submit} onInput={() => setResult(null)}>
            <fieldset className="rsvp-group">
              <legend>{l.guestDetails}</legend>
              <label htmlFor="guest-name">{l.fullName}</label>
              <input id="guest-name" name="name" type="text" maxLength={100} required value={name}
                onChange={(e) => { checkName(e.currentTarget); setName(e.target.value) }} />
            </fieldset>
            <fieldset className="rsvp-group">
              <legend>{l.attendance}</legend>
              <p id="attendance-question" className="field-hint">{l.attendanceQuestion}</p>
              <label className="radio-choice">
                <input type="radio" name="attendance" value="yes" required aria-describedby="attendance-question" checked={attendance === 'yes'} onChange={() => setAttendance('yes')} /> {l.yes}
              </label>
              <label className="radio-choice">
                <input type="radio" name="attendance" value="no" checked={attendance === 'no'} onChange={() => setAttendance('no')} /> {l.no}
              </label>
            </fieldset>
            <fieldset className="rsvp-party" hidden={!attending} disabled={!attending}>
              <legend>{l.party}</legend>
              <label className="radio-choice">
                <input type="radio" name="partyType" value="solo" required checked={partyType === 'solo'} onChange={() => setPartyType('solo')} /> {l.solo}
              </label>
              <label className="radio-choice">
                <input type="radio" name="partyType" value="with-guests" checked={partyType === 'with-guests'} onChange={() => setPartyType('with-guests')} /> {l.withGuests}
              </label>
              <fieldset className="rsvp-guests" hidden={!withGuests} disabled={!withGuests}>
                <legend>{l.additional}</legend>
                <label htmlFor="guest-count">{l.guestCount}</label>
                <p className="field-hint" id="guest-count-hint">{l.guestCountHint}</p>
                <input id="guest-count" name="guestCount" type="number" inputMode="numeric" min={1} max={50} step={1} required aria-describedby="guest-count-hint"
                  ref={countInput} value={guestCount}
                  onChange={(e) => { setGuestCount(e.target.value); setValidCount(e.target.validity.valid ? e.target.valueAsNumber : 0) }} />
                <div className="rsvp-names">
                  {Array.from({ length: withGuests ? validCount : 0 }, (_, i) => (
                    <div key={i}>
                      <label htmlFor={`guest-name-${i + 1}`}>{fill(l.guestName, { n: i + 1 })}</label>
                      <input id={`guest-name-${i + 1}`} name="guestName" type="text" maxLength={100} required value={guestNames[i] ?? ''}
                        onChange={(e) => { checkName(e.currentTarget); setGuestNames((prev) => { const next = [...prev]; next[i] = e.target.value; return next }) }} />
                    </div>
                  ))}
                </div>
              </fieldset>
            </fieldset>
            <button className="button button-lilac" type="submit">{l.submit} <span aria-hidden="true">→</span></button>
            <div className="rsvp-result" role="status">{result && <><p>{result.text}</p><p>{result.draft}</p></>}</div>
          </form>
          <p className="wa-fallback">
            <a href={whatsapp + '?text=' + encodeStrict(c.whatsapp.fallbackText)} target="_blank" rel="noreferrer">{c.whatsapp.label}</a><br />{c.whatsapp.display}
          </p>
        </div>
      </div>
    </PaintedSection>
  )
}
