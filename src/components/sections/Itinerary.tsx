import { useRef } from 'react'
import { motion, useScroll } from 'motion/react'
import { Flame, Flower2, Sparkles, Sun, Utensils, Wine, type LucideIcon } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Reveal } from '@/components/motion/Reveal'
import { SectionHeading } from '@/components/SectionHeading'
import { eventDays } from '@/config/site'
import { useApp } from '@/providers/AppProviders'
import type { EventId } from '@/i18n/translations'

const ICONS: Record<EventId, LucideIcon> = { sagai: Sparkles, cocktail: Wine, haldi: Sun, mandha: Utensils, varmala: Flower2, pheras: Flame }

function Timeline({ ids }: { ids: EventId[] }) {
  const { t } = useApp()
  const ref = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  return (
    <ol ref={ref} className="relative ml-5 space-y-2 border-l border-border pb-2 pl-7">
      <motion.span aria-hidden style={{ scaleY: scrollYProgress }} className="absolute -left-px top-0 h-full w-0.5 origin-top bg-gradient-to-b from-gold to-primary" />
      {ids.map((id, i) => {
        const e = t.itinerary.events[id]
        const Icon = ICONS[id]
        return (
          <li key={id} className="relative">
            <span aria-hidden className="absolute -left-[2.85rem] top-4 grid size-9 place-items-center rounded-full border border-gold/50 bg-card text-gold shadow-md"><Icon className="size-4" /></span>
            <Reveal from="left" distance={22} delay={i * 0.05}>
              <div className="rounded-2xl border border-transparent px-3 py-3 transition-colors hover:border-border hover:bg-card/60">
                <p className="eyebrow text-gold">{e.when}</p>
                <h3 className="mt-0.5 text-2xl leading-tight sm:text-3xl">{e.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">{e.desc}</p>
              </div>
            </Reveal>
          </li>
        )
      })}
    </ol>
  )
}

export function Itinerary() {
  const { t } = useApp()
  return (
    <section id="itinerary" aria-labelledby="itin-title" className="relative bg-secondary px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-3xl">
        <SectionHeading eyebrow={t.itinerary.eyebrow} title={t.itinerary.title}>{t.itinerary.intro}</SectionHeading>
        <Accordion type="multiple" defaultValue={['d1', 'd2']} className="space-y-4">
          {eventDays.map(({ day, ids }) => {
            const d = day === 1 ? t.itinerary.day1 : t.itinerary.day2
            return (
              <Reveal key={day}>
                <AccordionItem value={`d${day}`} className="overflow-hidden rounded-3xl border bg-card/70 px-4 backdrop-blur sm:px-6">
                  <AccordionTrigger className="items-center py-5 hover:no-underline">
                    <span className="flex items-center gap-4 text-left">
                      <span className="font-serif text-6xl leading-none text-primary sm:text-7xl">{d.n}</span>
                      <span>
                        <span className="eyebrow block text-gold">{d.weekday}</span>
                        <span className="font-serif text-2xl sm:text-3xl">{d.title}</span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-4 pt-2"><Timeline ids={ids} /></AccordionContent>
                </AccordionItem>
              </Reveal>
            )
          })}
        </Accordion>
      </div>
    </section>
  )
}
