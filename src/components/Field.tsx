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
      {/* Reserved line: errors and hints never push the layout around. */}
      <p className={error ? 'min-h-5 text-sm leading-5 text-destructive' : 'min-h-5 text-xs leading-5 text-muted-foreground'} role={error ? 'alert' : undefined}>
        {error ? (errors[error] ?? error) : hint}
      </p>
    </div>
  )
}
