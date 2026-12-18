import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Jasmine } from '@/components/Jasmine'
import { Reveal, SplitWords } from '@/components/motion/Reveal'
import { RsvpForm } from '@/components/forms/RsvpForm'
import { TravelForm } from '@/components/forms/TravelForm'
import { MessageForm } from '@/components/forms/MessageForm'
import { useApp } from '@/providers/AppProviders'

export function Rsvp() {
  const { t } = useApp()
  return (
    <section id="rsvp" aria-labelledby="rsvp-title" className="bg-background px-4 py-20 sm:px-6 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-16">
        <div className="md:sticky md:top-24 md:self-start">
          <Jasmine className="mb-4 size-14 animate-float text-primary motion-reduce:animate-none" />
          <Reveal><p className="eyebrow mb-3 text-gold">{t.rsvp.eyebrow}</p></Reveal>
          <h2 id="rsvp-title" className="text-[clamp(2.6rem,10vw,4.6rem)] leading-[1.02] tracking-[-0.04em]">
            <SplitWords text={t.rsvp.titleA} className="block" />
            <SplitWords text={t.rsvp.titleB} delay={0.2} className="block italic text-primary" />
          </h2>
          <Reveal delay={0.3}><p className="mt-5 max-w-[38ch] text-lg text-muted-foreground">{t.rsvp.body}</p></Reveal>
        </div>
        <Reveal from="up" distance={40}>
          <Card className="rounded-3xl border-primary/30 bg-card/90 shadow-xl">
            <CardContent className="pt-6">
              <Tabs defaultValue="rsvp">
                <TabsList className="mb-6 grid h-12 w-full grid-cols-3 rounded-full">
                  {(['rsvp', 'travel', 'contact'] as const).map((k) => <TabsTrigger key={k} value={k} className="rounded-full">{t.rsvp.tabs[k]}</TabsTrigger>)}
                </TabsList>
                <TabsContent value="rsvp" className="animate-in fade-in slide-in-from-bottom-2 duration-300"><RsvpForm /></TabsContent>
                <TabsContent value="travel" className="animate-in fade-in slide-in-from-bottom-2 duration-300"><TravelForm /></TabsContent>
                <TabsContent value="contact" className="animate-in fade-in slide-in-from-bottom-2 duration-300"><MessageForm /></TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </Reveal>
      </div>
    </section>
  )
}
