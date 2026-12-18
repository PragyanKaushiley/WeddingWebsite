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

export function TravelForm() {
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<TravelValues>({
    resolver: zodResolver(travelSchema),
    defaultValues: { transport: 'flying', needsStay: false, needsRide: false },
  })
  const { busy, submit } = useSubmit('travel', () => reset())

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Full name" error={errors.name?.message} htmlFor="travel-name"><Input id="travel-name" {...register('name')} /></Field>
        <Field label="Email" error={errors.email?.message} htmlFor="travel-email"><Input type="email" id="travel-email" {...register('email')} /></Field>
        <Field label="Arrival date" error={errors.arrival?.message} htmlFor="travel-arrival"><Input type="date" id="travel-arrival" {...register('arrival')} /></Field>
        <Field label="Departure date" htmlFor="travel-departure"><Input type="date" id="travel-departure" {...register('departure')} /></Field>
      </div>
      <Field label="How are you getting there?" htmlFor="travel-transport">
        <Controller name="transport" control={control} render={({ field }) => (
          <Select value={field.value} onValueChange={field.onChange}>
            <SelectTrigger id="travel-transport" className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="flying">Flying</SelectItem>
              <SelectItem value="driving">Driving</SelectItem>
              <SelectItem value="train">Train</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        )} />
      </Field>
      <div className="space-y-3">
        <Controller name="needsStay" control={control} render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox id="stay" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
            <Label htmlFor="stay">I need help finding accommodation</Label>
          </div>
        )} />
        <Controller name="needsRide" control={control} render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox id="ride" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
            <Label htmlFor="ride">I need a ride to/from the venue</Label>
          </div>
        )} />
      </div>
      <Field label="Anything else we should know?" htmlFor="travel-notes"><Textarea rows={3} id="travel-notes" {...register('notes')} /></Field>
      <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Share travel details'}</Button>
    </form>
  )
}
