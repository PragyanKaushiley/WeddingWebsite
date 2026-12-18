import { Section } from '@/components/Section'
import { FadeIn } from '@/components/FadeIn'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { RsvpForm } from '@/components/forms/RsvpForm'
import { TravelForm } from '@/components/forms/TravelForm'
import { MessageForm } from '@/components/forms/MessageForm'
import { site } from '@/config/site'

export function Respond() {
  return (
    <Section id="respond" eyebrow={`Kindly reply by ${site.rsvpDeadline}`} title="RSVP & Travel" className="bg-secondary/50">
      <FadeIn>
        <Card className="mx-auto max-w-2xl">
          <CardContent className="pt-6">
            <Tabs defaultValue="rsvp">
              <TabsList className="mb-6 grid w-full grid-cols-3">
                <TabsTrigger value="rsvp">RSVP</TabsTrigger>
                <TabsTrigger value="travel">Travel</TabsTrigger>
                <TabsTrigger value="message">Contact</TabsTrigger>
              </TabsList>
              <TabsContent value="rsvp"><RsvpForm /></TabsContent>
              <TabsContent value="travel"><TravelForm /></TabsContent>
              <TabsContent value="message"><MessageForm /></TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </FadeIn>
    </Section>
  )
}
