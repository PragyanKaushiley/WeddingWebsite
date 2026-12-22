/** The only place that knows where RSVPs are stored: a Google Apps Script web app (apps-script/Code.gs). */

export interface RsvpReply {
  /** Stays the same when the same reply is sent again, so the sheet keeps one row. */
  id: string
  name: string
  phone: string
  attending: boolean
  /** Names of the people coming with the guest */
  guests: string[]
  /** Spam trap: people never see this field, so it is empty for them. */
  website: string
}

const URL = import.meta.env.VITE_RESPONSES_URL

/** Resolves only when the sheet confirms the row was saved. */
export async function saveRsvp(reply: RsvpReply): Promise<void> {
  if (!URL) throw new Error('VITE_RESPONSES_URL is not set')
  const response = await fetch(URL, {
    method: 'POST',
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(reply),
    signal: AbortSignal.timeout(20000),
  })
  const result = await response.json()
  if (!result.ok) throw new Error('The sheet did not save the reply')
}
