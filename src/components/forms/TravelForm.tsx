import { BedDouble } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Field } from '@/components/Field'
import { useSubmit } from '@/components/useSubmit'
import { travelSchema, type TravelValues } from '@/lib/schemas'
import { DEMO_SUBMIT } from '@/config/site'
import { useApp } from '@/providers/AppProviders'

export function TravelForm() {
  const { t } = useApp()
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<TravelValues>({
    resolver: zodResolver(travelSchema),
    defaultValues: { transport: 'flying', needsPickup: false, needsDrop: false },
  })
  const { busy, submit } = useSubmit('travel', () => reset())
  return (
    <form onSubmit={DEMO_SUBMIT ? (e) => { e.preventDefault(); void submit() } : handleSubmit(submit)} className="space-y-2" noValidate>
      <Field label={t.form.name} error={errors.name?.message} htmlFor="tr-name"><Input id="tr-name" autoComplete="name" className="h-11" {...register('name')} /></Field>
      <Field label={t.form.contact} error={errors.contact?.message} htmlFor="tr-contact"><Input id="tr-contact" inputMode="email" className="h-11" {...register('contact')} /></Field>
      <Field label={t.form.transport} htmlFor="tr-mode">
        <Controller name="transport" control={control} render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger id="tr-mode" className="h-11 w-full sm:w-56"><SelectValue /></SelectTrigger>
            <SelectContent>{(Object.keys(t.form.transports) as (keyof typeof t.form.transports)[]).map((k) => <SelectItem key={k} value={k}>{t.form.transports[k]}</SelectItem>)}</SelectContent>
          </Select>
        )} />
      </Field>
      <Field label={t.form.arrivalPoint} hint={t.form.arrivalPointHint} error={errors.arrivalPoint?.message} htmlFor="tr-point"><Input id="tr-point" className="h-11" {...register('arrivalPoint')} /></Field>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label={t.form.arrival} error={errors.arrival?.message} htmlFor="tr-arr"><Input id="tr-arr" type="date" className="h-11" {...register('arrival')} /></Field>
        <Field label={t.form.arrivalTime} htmlFor="tr-time"><Input id="tr-time" type="time" className="h-11" {...register('arrivalTime')} /></Field>
      </div>
      <Field label={t.form.tripNo} htmlFor="tr-no"><Input id="tr-no" className="h-11" {...register('tripNo')} /></Field>
      <Field label={t.form.departure} htmlFor="tr-dep"><Input id="tr-dep" type="date" className="h-11" {...register('departure')} /></Field>
      <div className="grid gap-2 pb-3">
        {(['needsPickup', 'needsDrop'] as const).map((n) => (
          <Controller key={n} name={n} control={control} render={({ field }) => (
            <Label htmlFor={`tr-${n}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-background/50 px-4 py-3 text-sm font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent">
              <Checkbox id={`tr-${n}`} checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />{t.form[n]}
            </Label>
          )} />
        ))}
      </div>
      <p className="flex items-start gap-3 rounded-xl border border-gold/40 bg-accent/50 px-4 py-3 text-sm"><BedDouble className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />{t.form.stayInfo}</p>
      <div className="pt-3"><Field label={t.form.stayNeeds} hint={t.form.stayNeedsHint} htmlFor="tr-stay"><Textarea id="tr-stay" rows={2} {...register('stayNeeds')} /></Field></div>
      <Field label={t.form.notes} htmlFor="tr-notes"><Textarea id="tr-notes" rows={3} {...register('notes')} /></Field>
      <Button type="submit" size="lg" disabled={busy} className="h-12 w-full rounded-full">{busy ? t.form.sending : t.form.sendTravel}</Button>
    </form>
  )
}
