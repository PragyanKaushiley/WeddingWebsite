/**
 * Response storage.
 *
 * Production: set VITE_RESPONSES_URL to a Google Apps Script web-app URL
 * (see apps-script/Code.gs). Every response becomes a row in a Google Sheet
 * you own: free, no server, works from any static host.
 *
 * Development (no URL set): responses are kept in localStorage so the whole
 * flow can be tested offline.
 *
 * To swap the backend (Supabase, Formspree, ...) only this file changes.
 */
export type FormKind = 'rsvp' | 'travel' | 'message'

const ENDPOINT = import.meta.env.VITE_RESPONSES_URL as string | undefined
const LOCAL_KEY = 'wedding-responses'

export async function submitResponse(kind: FormKind, data: object): Promise<void> {
  const payload = { kind, submittedAt: new Date().toISOString(), ...data }

  if (!ENDPOINT) {
    const all = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]') as unknown[]
    localStorage.setItem(LOCAL_KEY, JSON.stringify([...all, payload]))
    console.info('[dev] response saved to localStorage:', payload)
    return
  }

  // text/plain avoids a CORS preflight, which Apps Script does not answer.
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  })
  const json = (await res.json().catch(() => null)) as { ok?: boolean } | null
  if (!res.ok || !json?.ok) throw new Error('Submission failed')
}
