import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { submitResponse, type FormKind } from '@/lib/submit'
import { DEMO_SUBMIT } from '@/config/site'
import { useApp } from '@/providers/AppProviders'

// In demo mode this counter is shared by every form so clicks alternate success / error.
let demoClicks = 0

export function useSubmit(kind: FormKind, onDone?: () => void) {
  const { t } = useApp()
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const timer = useRef<number>(0)
  const submit = async (data: object = {}) => {
    if (DEMO_SUBMIT) {
      const ok = demoClicks++ % 2 === 0
      ;(ok ? toast.success : toast.error)(ok ? t.rsvp.saved : t.rsvp.failed)
      return
    }
    setBusy(true)
    try {
      await submitResponse(kind, data)
      toast.success(t.rsvp.saved)
      onDone?.()
      setSent(true)
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setSent(false), 4000)
    } catch {
      toast.error(t.rsvp.failed)
    } finally {
      setBusy(false)
    }
  }
  return { busy, sent, submit }
}
