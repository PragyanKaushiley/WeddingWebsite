import { useRef, useState, type FormEvent } from 'react'
import { useContent } from '@/content'
import { saveRsvp, type RsvpReply } from '@/lib/submit'
import { guestTotal, MAX_GUESTS, nameProblem, normalisePhone } from '@/lib/validate'
import { PaintedSection } from './PaintedSection'
import { RsvpDrawer } from './RsvpDrawer'

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

export function Rsvp() {
  const c = useContent().rsvp
  const l = c.labels
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [attendance, setAttendance] = useState('')
  const [partyType, setPartyType] = useState('')
  const [guestCount, setGuestCount] = useState('1')
  const [guestNames, setGuestNames] = useState<string[]>([])
  /** Error text by field id */
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'saved' | 'failed' | null>(null)
  const [saving, setSaving] = useState(false)
  const [sentYes, setSentYes] = useState(false)
  /** The reply as last submitted, so later typing does not change what is retried or shared. */
  const sent = useRef<{ key: string; reply: RsvpReply; message: string } | null>(null)

  const validCount = guestTotal(guestCount)
  const attending = attendance === 'yes'
  const withGuests = attending && partyType === 'with-guests'
  const whatsapp = 'https://wa.me/' + c.whatsapp.number

  /** Also escape ! ' ( ) *, as the original's hand-written reply link did. */
  const encodeStrict = (text: string) => encodeURIComponent(text).replace(/[!'()*]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase())

  const nameError = (value: string) => {
    const problem = nameProblem(value)
    return problem === 'missing' ? l.nameError : problem === 'invalid' ? l.nameInvalid : ''
  }
  const phoneError = (value: string) => (!value.trim() ? l.phoneMissing : normalisePhone(value) ? '' : l.phoneError)

  const setError = (id: string, text: string) => setErrors((prev) => ({ ...prev, [id]: text }))

  /** Every visible field's error, in the order the fields appear. */
  function check() {
    const found: [string, string][] = [['guest-name', nameError(name)], ['guest-phone', phoneError(phone)]]
    if (!attendance) found.push(['attendance-yes', l.attendanceError])
    if (attending && !partyType) found.push(['party-solo', l.partyError])
    if (withGuests) {
      found.push(['guest-count', validCount ? '' : l.guestCountError])
      for (let i = 0; i < validCount; i++) found.push([`guest-name-${i + 1}`, nameError(guestNames[i] ?? '')])
    }
    return found.filter(([, text]) => text)
  }

  /** What a field needs to be marked wrong and to have its message read out. */
  const invalid = (id: string, hint?: string) => ({
    'aria-invalid': errors[id] ? true : undefined,
    'aria-describedby': [hint, errors[id] && id + '-error'].filter(Boolean).join(' ') || undefined,
  })
  const message = (id: string) => errors[id] && <p className="field-error" id={id + '-error'} role="alert">{errors[id]}</p>

  async function save() {
    setSaving(true)
    try {
      await saveRsvp(sent.current!.reply)
      setSentYes(sent.current!.reply.attending)
      setStatus('saved')
    } catch {
      setStatus('failed')
    } finally {
      setSaving(false)
    }
  }

  function share() {
    window.open(whatsapp + '?text=' + encodeURIComponent(sent.current!.message), '_blank', 'noopener,noreferrer')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found = check()
    setErrors(Object.fromEntries(found))
    if (found.length) {
      document.getElementById(found[0][0])?.focus()
      return
    }
    const who = name.trim()
    const party = [who, ...(withGuests ? guestNames.slice(0, validCount).map((n) => n.trim()) : [])]
    const count = party.length
    const greeting = fill(c.messages.greeting, { name: who })
    const body =
      attendance === 'no'
        ? c.messages.declined
        : (count === 1 ? c.messages.singular : c.messages.plural) + '\n' + count + ' ' + (count === 1 ? c.messages.guestSingular : c.messages.guestPlural) + ' attending — ' + party.join(', ') + '.'
    const answer = { name: who, phone: normalisePhone(phone)!, attending: attendance === 'yes', guests: party.slice(1), website }
    const key = JSON.stringify(answer)
    const id = sent.current?.key === key ? sent.current.reply.id : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
    sent.current = { key, reply: { id, ...answer }, message: greeting + '\n\n' + body }
    save()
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
          <p className="rsvp-note" id="rsvp-note">{c.note}</p>
          <form noValidate autoComplete="off" method="post" aria-describedby="rsvp-note" onSubmit={submit}>
            <fieldset className="rsvp-group">
              <legend>{l.guestDetails}</legend>
              <label htmlFor="guest-name">{l.fullName}</label>
              <input id="guest-name" name="name" type="text" autoComplete="name" autoCapitalize="words" maxLength={100} required value={name} {...invalid('guest-name')}
                onChange={(e) => { setName(e.target.value); setError('guest-name', '') }} />
              {message('guest-name')}
              <label htmlFor="guest-phone" className="phone-label">{l.phone}</label>
              <input id="guest-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={25} required value={phone} {...invalid('guest-phone')}
                onChange={(e) => { setPhone(e.target.value); setError('guest-phone', '') }} />
              {message('guest-phone')}
              <input className="trap" name="website" type="text" tabIndex={-1} aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </fieldset>
            <fieldset className="rsvp-group">
              <legend>{l.attendance}</legend>
              <p id="attendance-question" className="field-hint">{l.attendanceQuestion}</p>
              <label className="radio-choice">
                <input id="attendance-yes" type="radio" name="attendance" value="yes" required {...invalid('attendance-yes', 'attendance-question')} checked={attendance === 'yes'} onChange={() => { setAttendance('yes'); setError('attendance-yes', '') }} /> {l.yes}
              </label>
              <label className="radio-choice">
                <input type="radio" name="attendance" value="no" checked={attendance === 'no'} onChange={() => { setAttendance('no'); setError('attendance-yes', '') }} /> {l.no}
              </label>
              {message('attendance-yes')}
            </fieldset>
            <fieldset className="rsvp-party" hidden={!attending} disabled={!attending}>
              <legend>{l.party}</legend>
              <label className="radio-choice">
                <input id="party-solo" type="radio" name="partyType" value="solo" required {...invalid('party-solo')} checked={partyType === 'solo'} onChange={() => { setPartyType('solo'); setError('party-solo', '') }} /> {l.solo}
              </label>
              <label className="radio-choice">
                <input type="radio" name="partyType" value="with-guests" checked={partyType === 'with-guests'} onChange={() => { setPartyType('with-guests'); setError('party-solo', '') }} /> {l.withGuests}
              </label>
              {message('party-solo')}
              <fieldset className="rsvp-guests" hidden={!withGuests} disabled={!withGuests}>
                <legend>{l.additional}</legend>
                <label htmlFor="guest-count">{l.guestCount}</label>
                <p className="field-hint" id="guest-count-hint">{l.guestCountHint}</p>
                <input id="guest-count" name="guestCount" type="number" inputMode="numeric" min={1} max={MAX_GUESTS} step={1} required {...invalid('guest-count', 'guest-count-hint')}
                  value={guestCount}
                  onChange={(e) => { setGuestCount(e.target.value); setError('guest-count', '') }} />
                {message('guest-count')}
                <div className="rsvp-names">
                  {Array.from({ length: withGuests ? validCount : 0 }, (_, i) => (
                    <div key={i}>
                      <label htmlFor={`guest-name-${i + 1}`}>{fill(l.guestName, { n: i + 1 })}</label>
                      <input id={`guest-name-${i + 1}`} name="guestName" type="text" autoComplete="off" autoCapitalize="words" maxLength={100} required value={guestNames[i] ?? ''} {...invalid(`guest-name-${i + 1}`)}
                        onChange={(e) => { setGuestNames((prev) => { const next = [...prev]; next[i] = e.target.value; return next }); setError(`guest-name-${i + 1}`, '') }} />
                      {message(`guest-name-${i + 1}`)}
                    </div>
                  ))}
                </div>
              </fieldset>
            </fieldset>
            <button className="button button-lilac" type="submit" disabled={saving}>{saving ? c.drawer.saving : l.submit} <span aria-hidden="true">→</span></button>
          </form>
          <p className="wa-fallback">
            <a href={whatsapp + '?text=' + encodeStrict(c.whatsapp.fallbackText)} target="_blank" rel="noreferrer">{c.whatsapp.label}</a><br />{c.whatsapp.display}
          </p>
        </div>
      </div>
      <RsvpDrawer status={status} saving={saving} attending={sentYes} onShare={share} onRetry={save} onClose={() => setStatus(null)} />
    </PaintedSection>
  )
}
