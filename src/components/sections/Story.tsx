import { Section } from '@/components/Section'
import { FadeIn } from '@/components/FadeIn'

export function Story() {
  return (
    <Section id="story" eyebrow="How it began" title="Our Story" className="bg-secondary/50">
      <FadeIn>
        <p className="mx-auto max-w-2xl text-center text-lg leading-relaxed text-muted-foreground">
          Placeholder: tell the story of how you met, the proposal, and what this day means to you.
        </p>
      </FadeIn>
    </Section>
  )
}
