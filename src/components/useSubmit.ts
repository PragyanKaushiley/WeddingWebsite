import { useState } from 'react'
import { toast } from 'sonner'
import { submitResponse, type FormKind } from '@/lib/submit'

export function useSubmit(kind: FormKind, onDone: () => void) {
  const [busy, setBusy] = useState(false)
  const submit = async (data: object) => {
    setBusy(true)
    try {
      await submitResponse(kind, data)
      toast.success('Thank you! Your response has been saved.')
      onDone()
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return { busy, submit }
}
