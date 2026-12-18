import { useState } from 'react'
import { toast } from 'sonner'
import { submitResponse, type FormKind } from '@/lib/submit'
import { useApp } from '@/providers/AppProviders'

export function useSubmit(kind: FormKind, onDone: () => void) {
  const { t } = useApp()
  const [busy, setBusy] = useState(false)
  const submit = async (data: object) => {
    setBusy(true)
    try {
      await submitResponse(kind, data)
      toast.success(t.rsvp.saved)
      onDone()
    } catch {
      toast.error(t.rsvp.failed)
    } finally {
      setBusy(false)
    }
  }
  return { busy, submit }
}
