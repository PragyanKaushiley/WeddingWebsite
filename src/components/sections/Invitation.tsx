import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Jasmine } from '@/components/Jasmine'
import { Reveal, RevealImage, SplitWords } from '@/components/motion/Reveal'
import { useApp } from '@/providers/AppProviders'
import garden from '@/assets/garden.webp'
import gardenPose from '@/assets/garden-pose.webp'

export function Invitation() {
  const { t } = useApp()
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])
  const rotate = useTransform(scrollYProgress, [0, 1], [-20, 40])

  return (
    <section id="invitation" aria-labelledby="inv-title" className="overflow-hidden bg-background px-4 py-20 sm:px-6 sm:py-28">
      <div ref={ref} className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
        <div>
          <motion.div style={{ rotate: reduce ? 0 : rotate }} className="mb-5 w-fit text-primary"><Jasmine className="size-14" /></motion.div>
          <Reveal><Badge variant="outline" className="eyebrow mb-4 border-gold/50 px-3 py-1 text-gold">{t.invitation.eyebrow}</Badge></Reveal>
          <h2 id="inv-title" className="text-[clamp(2.6rem,10vw,4.6rem)] leading-[1.02] tracking-[-0.04em]">
            <SplitWords text={t.invitation.titleA} className="block" />
            <SplitWords text={t.invitation.titleB} delay={0.25} className="block italic text-primary" />
          </h2>
          <Reveal delay={0.3}><p className="mt-6 max-w-[38ch] text-lg leading-relaxed text-muted-foreground">{t.invitation.body}</p></Reveal>
          <Reveal delay={0.4}>
            <a href="#itinerary" className="group mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {t.invitation.link}<ArrowDown className="size-4 transition-transform group-hover:translate-y-1" />
            </a>
          </Reveal>
        </div>
        <motion.figure style={{ y: reduce ? 0 : imgY }} className="rounded-sm border border-primary/40 bg-card p-2.5 shadow-xl">
          <RevealImage>
            <div className="garden-scene relative aspect-[3/2] overflow-hidden" data-ambient={reduce ? 'paused' : 'playing'}>
              <img src={garden} alt={t.invitation.alt} width={1100} height={734} loading="lazy" className="absolute inset-0 size-full object-cover" />
              <img src={gardenPose} alt="" width={1100} height={734} loading="lazy" className="garden-pose" />
              <div className="garden-ripples" aria-hidden />
              <div className="garden-petals" aria-hidden>
                {[[17, 35, -3], [49, 28, -7], [78, 57, -10]].map(([x, y, d], i) => <i key={i} style={{ '--x': `${x}%`, '--y': `${y}%`, '--delay': `${d}s` } as React.CSSProperties} />)}
              </div>
            </div>
          </RevealImage>
          <figcaption className="flex items-baseline justify-between gap-2 px-1 pb-0.5 pt-2.5">
            <span className="eyebrow text-primary">{t.invitation.figure}</span>
            <span className="font-serif text-lg italic">{t.invitation.figureNote}</span>
          </figcaption>
        </motion.figure>
      </div>
    </section>
  )
}
