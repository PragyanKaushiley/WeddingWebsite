import type { ReactNode } from 'react'
import { FadeIn } from '@/components/FadeIn'
import { cn } from '@/lib/utils'

export function Section({ id, title, eyebrow, children, className }: {
  id: string; title: string; eyebrow?: string; children: ReactNode; className?: string
}) {
  return (
    <section id={id} className={cn('scroll-mt-16 px-6 py-24', className)}>
      <div className="mx-auto max-w-5xl">
        <FadeIn className="mb-12 text-center">
          {eyebrow && <p className="mb-3 text-xs uppercase tracking-[0.3em] text-primary">{eyebrow}</p>}
          <h2 className="text-4xl md:text-5xl">{title}</h2>
        </FadeIn>
        {children}
      </div>
    </section>
  )
}
