import { useEffect, useRef } from 'react'
import { useContent } from '@/content/ContentProvider'
import { Celebration } from './Celebration'
import { useMotion } from './motion'

interface Props {
  /** null keeps the drawer closed */
  status: 'saved' | 'failed' | null
  saving: boolean
  /** The saved reply is a yes */
  attending: boolean
  onShare: () => void
  onRetry: () => void
  onClose: () => void
}

/** Bottom sheet shown after an RSVP: confirms the save (or admits it failed) and offers WhatsApp. */
export function RsvpDrawer({ status, saving, attending, onShare, onRetry, onClose }: Props) {
  const c = useContent().rsvp.drawer
  const ref = useRef<HTMLDialogElement>(null)
  const { paused } = useMotion()

  useEffect(() => {
    const dialog = ref.current!
    if (status && !dialog.open) dialog.showModal()
    else if (!status && dialog.open) dialog.close()
  }, [status])

  const failed = status === 'failed'
  return (
    <dialog className="rsvp-drawer" ref={ref} aria-labelledby="drawer-title" aria-describedby="drawer-body" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      {status && (
        <div className="drawer-stage">
          {status === 'saved' && attending && !paused && <Celebration />}
          <div className="drawer-box">
          <div className="drawer-panel">
              <svg className="bloom" aria-hidden="true"><use href="#lotus" /></svg>
              <h3 id="drawer-title" tabIndex={-1} autoFocus>{failed ? c.failedTitle : c.savedTitle}</h3>
              <p id="drawer-body">{failed ? c.failedBody : c.savedBody}</p>
              {failed && <button type="button" className="button" disabled={saving} onClick={onRetry}>{saving ? c.saving : c.retry}</button>}
              <button type="button" className={failed ? 'drawer-secondary' : 'button'} onClick={onShare}>{failed ? c.sendInstead : c.share}</button>
              <button type="button" className="drawer-dismiss" onClick={() => ref.current!.close()}>{failed ? c.close : c.dismiss}</button>
          </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
