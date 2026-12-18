import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Field } from '@/components/Field'
import { useSubmit } from '@/components/useSubmit'
import { rsvpSchema, type RsvpValues } from '@/lib/schemas'

export function RsvpForm() {
  const { register, control, handleSubmit, reset, watch, formState: { errors } } =
    useForm<RsvpValues>({ resolver: zodResolver(rsvpSchema), defaultValues: { guests: '1' } })
  const { busy, submit } = useSubmit('rsvp', () => reset())
  const attending = watch('attending')

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Full name" error={errors.name?.message} htmlFor="rsvp-name"><Input id="rsvp-name" {...register('name')} /></Field>
        <Field label="Email" error={errors.email?.message} htmlFor="rsvp-email"><Input type="email" id="rsvp-email" {...register('email')} /></Field>
      </div>
      <Field label="Will you be attending?" error={errors.attending?.message}>
        <Controller name="attending" control={control} render={({ field }) => (
          <RadioGroup value={field.value ?? ''} onValueChange={field.onChange} className="flex gap-6">
            <div className="flex items-center gap-2"><RadioGroupItem value="yes" id="yes" /><Label htmlFor="yes">Joyfully accept</Label></div>
            <div className="flex items-center gap-2"><RadioGroupItem value="no" id="no" /><Label htmlFor="no">Regretfully decline</Label></div>
          </RadioGroup>
        )} />
      </Field>
      {attending === 'yes' && (
        <>
          <Field label="Number of guests (including you)" htmlFor="rsvp-guests">
            <Controller name="guests" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="rsvp-guests" className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>{[1, 2, 3, 4, 5].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
              </Select>
            )} />
          </Field>
          <Field label="Dietary requirements" htmlFor="rsvp-dietary"><Textarea rows={2} id="rsvp-dietary" {...register('dietary')} /></Field>
        </>
      )}
      <Field label="Message for the couple (optional)" htmlFor="rsvp-message"><Textarea rows={3} id="rsvp-message" {...register('message')} /></Field>
      <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send RSVP'}</Button>
    </form>
  )
}
