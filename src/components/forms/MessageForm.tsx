import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/Field'
import { useSubmit } from '@/components/useSubmit'
import { messageSchema, type MessageValues } from '@/lib/schemas'

export function MessageForm() {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<MessageValues>({ resolver: zodResolver(messageSchema) })
  const { busy, submit } = useSubmit('message', () => reset())
  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Full name" error={errors.name?.message} htmlFor="message-name"><Input id="message-name" {...register('name')} /></Field>
        <Field label="Email" error={errors.email?.message} htmlFor="message-email"><Input type="email" id="message-email" {...register('email')} /></Field>
      </div>
      <Field label="Message" error={errors.message?.message} htmlFor="message-message"><Textarea rows={5} id="message-message" {...register('message')} /></Field>
      <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</Button>
    </form>
  )
}
