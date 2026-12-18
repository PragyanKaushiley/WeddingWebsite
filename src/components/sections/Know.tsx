import { useEffect, useState } from 'react'
import { BedDouble, MessageCircleHeart, Plane, Shirt, type LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel'
import { Reveal } from '@/components/motion/Reveal'
import { SectionHeading } from '@/components/SectionHeading'
import { useApp } from '@/providers/AppProviders'
import { cn } from '@/lib/utils'

const ICONS: LucideIcon[] = [Plane, BedDouble, Shirt, MessageCircleHeart]

export function Know() {
  const { t } = useApp()
  const [api, setApi] = useState<CarouselApi>()
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!api) return
    const on = () => setIndex(api.selectedScrollSnap())
    on()
    api.on('select', on)
    return () => { api.off('select', on) }
  }, [api])

  return (
    <section id="know" className="overflow-hidden bg-background px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow={t.know.eyebrow} title={t.know.title} />
        <Reveal>
          <Carousel setApi={setApi} opts={{ align: 'start', dragFree: false }} className="relative">
            <CarouselContent className="-ml-3">
              {t.know.cards.map((c, i) => {
                const Icon = ICONS[i]
                return (
                  <CarouselItem key={i} className="basis-[84%] pl-3 sm:basis-1/2 lg:basis-1/3">
                    <Card className="h-full rounded-3xl border-gold/25 bg-card/80 transition-transform duration-300 hover:-translate-y-1">
                      <CardContent className="flex h-full flex-col gap-4 pt-6">
                        <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-foreground"><Icon className="size-5" /></span>
                        <h3 className="text-2xl leading-tight">{c.title}</h3>
                        <p className="text-muted-foreground">{c.body}</p>
                      </CardContent>
                    </Card>
                  </CarouselItem>
                )
              })}
            </CarouselContent>
            <CarouselPrevious className="-left-3 hidden sm:flex" />
            <CarouselNext className="-right-3 hidden sm:flex" />
          </Carousel>
          <div className="mt-6 flex items-center justify-center gap-2" role="tablist" aria-label={t.know.swipe}>
            {t.know.cards.map((_, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === index} aria-label={`${i + 1} / ${t.know.cards.length}`} onClick={() => api?.scrollTo(i)} className="group grid h-6 place-items-center px-2"><span className={cn('block h-2 rounded-full transition-all', i === index ? 'w-7 bg-primary' : 'w-2 bg-border group-hover:bg-muted-foreground/50')} /></button>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground sm:hidden">{t.know.swipe} →</p>
        </Reveal>
      </div>
    </section>
  )
}
