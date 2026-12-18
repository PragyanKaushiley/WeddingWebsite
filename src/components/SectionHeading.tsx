import { Reveal, SplitWords } from '@/components/motion/Reveal'
import { cn } from '@/lib/utils'

export function SectionHeading({ eyebrow, title, className, align = 'center', children }: {
  eyebrow: string; title: string; className?: string; align?: 'center' | 'left'; children?: React.ReactNode
}) {
  return (
    <div className={cn('mb-10 sm:mb-14', align === 'center' ? 'text-center' : 'text-left', className)}>
      <Reveal><p className="eyebrow mb-3 text-gold">{eyebrow}</p></Reveal>
      <SplitWords as="h2" text={title} className="text-[clamp(2.4rem,9vw,4.2rem)] leading-[1.05] tracking-[-0.03em]" />
      {children && <Reveal delay={0.2} className={cn('mt-4 text-muted-foreground', align === 'center' && 'mx-auto max-w-xl')}>{children}</Reveal>}
    </div>
  )
}
