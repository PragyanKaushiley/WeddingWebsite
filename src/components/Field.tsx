import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { useApp } from '@/providers/AppProviders'

export function Field({ label, error, htmlFor, hint, children }: { label: string; error?: string; htmlFor?: string; hint?: string; children: ReactNode }) {
  const { t } = useApp()
  const errors = t.form.errors as Record<string, string>
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="text-sm font-semibold">{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="animate-in fade-in slide-in-from-top-1 text-sm text-destructive" role="alert">{errors[error] ?? error}</p>}
    </div>
  )
}
