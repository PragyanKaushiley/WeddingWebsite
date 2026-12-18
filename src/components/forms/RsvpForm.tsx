import { Check } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Field } from '@/components/Field'
import { Collapse } from '@/components/Collapse'
import { useSubmit } from '@/components/useSubmit'
import { allEvents, DEMO_SUBMIT } from '@/config/site'
import { rsvpSchema, type RsvpValues } from '@/lib/schemas'
import { useApp } from '@/providers/AppProviders'

export function RsvpForm() {
  const { t } = useApp()
  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<RsvpValues>({
    resolver: zodResolver(rsvpSchema),
    defaultValues: { events: [], extra: '0' },
  })
  const { busy, sent, submit } = useSubmit('rsvp')
  const attending = watch('attending')
  const extra = Number(watch('extra') ?? 0)

  return (
    <form onSubmit={DEMO_SUBMIT ? (e) => { e.preventDefault(); void submit() } : handleSubmit((v) => submit({ ...v, events: v.attending === 'yes' ? v.events.join(', ') : '' }))} className="space-y-2" noValidate>
      <Field label={t.form.name} error={errors.name?.message} htmlFor="rsvp-name"><Input id="rsvp-name" autoComplete="name" className="h-11" {...register('name')} /></Field>
      <Field label={t.form.contact} error={errors.contact?.message} htmlFor="rsvp-contact"><Input id="rsvp-contact" autoComplete="email" inputMode="email" className="h-11" {...register('contact')} /></Field>
      <Field label={t.form.attending} error={errors.attending?.message}>
        <Controller name="attending" control={control} render={({ field }) => (
          <RadioGroup value={field.value ?? ''} onValueChange={field.onChange} className="grid gap-2 sm:grid-cols-2">
            {(['yes', 'no'] as const).map((v) => (
              <Label key={v} htmlFor={`att-${v}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-background/50 px-4 py-3 text-sm font-normal transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
                <RadioGroupItem value={v} id={`att-${v}`} />{t.form[v]}
              </Label>
            ))}
          </RadioGroup>
        )} />
      </Field>

      <Collapse open={attending === 'yes'}>
        <div className="space-y-2">
          <Field label={t.form.events} error={errors.events?.message}>
            <Controller name="events" control={control} render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-2">
                {allEvents.map((id) => (
                  <Label key={id} htmlFor={`ev-${id}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-background/50 px-4 py-3 text-sm font-normal transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
                    <Checkbox id={`ev-${id}`} checked={field.value.includes(id)} onCheckedChange={(c) => field.onChange(c === true ? [...field.value, id] : field.value.filter((x) => x !== id))} />
                    {t.itinerary.events[id].name}
                  </Label>
                ))}
              </div>
            )} />
          </Field>
          <Field label={t.form.extra} htmlFor="rsvp-extra">
            <Controller name="extra" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="rsvp-extra" className="h-11 w-28"><SelectValue /></SelectTrigger>
                <SelectContent>{[0, 1, 2, 3, 4, 5, 6].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </Field>
          <Collapse open={extra > 0}>
            <Field label={t.form.extraNames} hint={t.form.extraNamesHint} htmlFor="rsvp-names"><Textarea id="rsvp-names" rows={3} {...register('extraNames')} /></Field>
          </Collapse>
          <Field label={t.form.dietary} htmlFor="rsvp-diet"><Textarea id="rsvp-diet" rows={2} {...register('dietary')} /></Field>
        </div>
      </Collapse>
      <Field label={t.form.message} htmlFor="rsvp-msg"><Textarea id="rsvp-msg" rows={3} {...register('message')} /></Field>
      <Button type="submit" size="lg" disabled={busy} className="h-12 w-full gap-2 rounded-full">{busy ? t.form.sending : sent ? <><Check className="size-4" aria-hidden />{t.form.sentRsvp}</> : t.form.sendRsvp}</Button>
    </form>
  )
}
