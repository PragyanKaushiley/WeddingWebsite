import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Reveal } from '@/components/motion/Reveal'
import { SectionHeading } from '@/components/SectionHeading'
import { useApp } from '@/providers/AppProviders'

export function Faq() {
  const { t } = useApp()
  return (
    <section id="faq" className="bg-secondary px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-2xl">
        <SectionHeading eyebrow={t.faq.eyebrow} title={t.faq.title} />
        <Accordion type="single" collapsible defaultValue="q0" className="rounded-3xl border bg-card/70 px-5 backdrop-blur">
          {t.faq.items.map((f, i) => (
            <Reveal key={i} delay={i * 0.06}>
              <AccordionItem value={`q${i}`}>
                <AccordionTrigger className="font-serif text-xl hover:no-underline sm:text-2xl">{f.q}</AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            </Reveal>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
