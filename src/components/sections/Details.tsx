import { CalendarDays, MapPin, Clock } from 'lucide-react'
import { Section } from '@/components/Section'
import { FadeIn } from '@/components/FadeIn'
import { Card, CardContent } from '@/components/ui/card'
import { site } from '@/config/site'

const items = [
  { icon: CalendarDays, title: 'When', body: site.dateLabel },
  { icon: Clock, title: 'Time', body: 'Ceremony at 4:00 PM' },
  { icon: MapPin, title: 'Where', body: `${site.venue}, ${site.location}` },
]

export function Details() {
  return (
    <Section id="details" eyebrow="Save the date" title="The Details">
      <div className="grid gap-6 md:grid-cols-3">
        {items.map(({ icon: Icon, title, body }, i) => (
          <FadeIn key={title} delay={i * 0.1}>
            <Card className="h-full text-center">
              <CardContent className="flex flex-col items-center gap-3 pt-6">
                <Icon className="size-6 text-primary" />
                <h3 className="text-2xl">{title}</h3>
                <p className="text-muted-foreground">{body}</p>
              </CardContent>
            </Card>
          </FadeIn>
        ))}
      </div>
    </Section>
  )
}
