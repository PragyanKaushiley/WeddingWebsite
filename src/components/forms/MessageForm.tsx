import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/Field'
import { useSubmit } from '@/components/useSubmit'
import { messageSchema, type MessageValues } from '@/lib/schemas'
import { DEMO_SUBMIT } from '@/config/site'
import { useApp } from '@/providers/AppProviders'

export function MessageForm() {
  const { t } = useApp()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<MessageValues>({ resolver: zodResolver(messageSchema) })
  const { busy, submit } = useSubmit('message', () => reset())
  return (
    <form onSubmit={DEMO_SUBMIT ? (e) => { e.preventDefault(); void submit() } : handleSubmit(submit)} className="space-y-2" noValidate>
      <Field label={t.form.name} error={errors.name?.message} htmlFor="ms-name"><Input id="ms-name" autoComplete="name" className="h-11" {...register('name')} /></Field>
      <Field label={t.form.contact} error={errors.contact?.message} htmlFor="ms-contact"><Input id="ms-contact" inputMode="email" className="h-11" {...register('contact')} /></Field>
      <Field label={t.form.yourMessage} error={errors.message?.message} htmlFor="ms-msg"><Textarea id="ms-msg" rows={5} {...register('message')} /></Field>
      <Button type="submit" size="lg" disabled={busy} className="h-12 w-full rounded-full">{busy ? t.form.sending : t.form.sendMessage}</Button>
    </form>
  )
}
