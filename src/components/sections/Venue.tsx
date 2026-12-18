import { CalendarPlus, ExternalLink, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Jasmine } from '@/components/Jasmine'
import { Reveal } from '@/components/motion/Reveal'
import { site } from '@/config/site'
import { downloadIcs } from '@/lib/ics'
import { useApp } from '@/providers/AppProviders'

export function Venue() {
  const { t } = useApp()
  return (
    <section id="venue" aria-labelledby="venue-title" className="border-y bg-deep px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-3xl">
        <div className="relative rounded-3xl border border-border p-8 text-center outline outline-1 -outline-offset-8 outline-border sm:p-14 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_72%)]">
          <Jasmine className="mx-auto mb-4 size-14 animate-float text-gold motion-reduce:animate-none" />
          <p className="eyebrow mb-3 text-gold">{t.venue.eyebrow}</p>
          <h2 id="venue-title" className="text-[clamp(2.3rem,9vw,4.2rem)] leading-[1.02] tracking-[-0.04em]">{t.venue.title}</h2>
          <p className="mt-4 flex items-start justify-center gap-2 text-primary"><MapPin className="mt-1 size-4 shrink-0" aria-hidden /><span>{t.venue.address}<br />{t.venue.city}</span></p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 rounded-full"><a href={site.mapsUrl} target="_blank" rel="noopener noreferrer">{t.venue.maps}<ExternalLink className="ml-1 size-4" /></a></Button>
            <Button size="lg" variant="outline" className="h-12 rounded-full" onClick={() => downloadIcs(t)}><CalendarPlus className="mr-1 size-4" />{t.venue.calendar}</Button>
          </div>
          <p className="mx-auto mt-6 max-w-[42ch] text-sm text-muted-foreground">{t.venue.note}</p>
          <a href={site.venueUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">{t.venue.website}<ExternalLink className="size-3.5" /></a>
        </div>
      </Reveal>
    </section>
  )
}
