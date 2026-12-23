import { useEffect, useRef, useState, type ComponentType } from 'react'
import { useContent, useLayout } from '@/content/ContentProvider'
import type { SectionType } from '@/content/types'
import { Celebrations } from './Celebrations'
import { Countdown } from './Countdown'
import { Hero } from './Hero'
import { Interlude } from './Interlude'
import { Invitation } from './Invitation'
import { Masthead } from './Masthead'
import { usePageMotion } from './motion'
import { PaintedSection } from './PaintedSection'
import { Rsvp } from './Rsvp'
import { Venue } from './Venue'

/**
 * Maps each section type to its component. To add a new kind of section, write the component,
 * add its key to `SectionType` in `src/content/types.ts` and register it here.
 */
export const sectionRegistry: Record<SectionType, ComponentType> = {
  hero: Hero,
  countdown: Countdown,
  invitation: Invitation,
  celebrations: Celebrations,
  interlude: Interlude,
  venue: Venue,
  rsvp: Rsvp,
}

function ToTop() {
  const { ui } = useContent()
  const [hidden, setHidden] = useState(true)
  useEffect(() => {
    // Not needed over the hero, or once the footer (which has its own link) is on screen.
    const areas = [...document.querySelectorAll('.hero, .site-footer')]
    const onScreen = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) onScreen.add(target)
        else onScreen.delete(target)
      }
      setHidden(onScreen.size > 0)
    })
    areas.forEach((area) => observer.observe(area))
    return () => observer.disconnect()
  }, [])
  return (
    <a className="to-top" href="#top" aria-label={ui.backToTop} title={ui.backToTop} hidden={hidden} onClick={() => document.body.focus({ preventScroll: true })}>
      <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 15L16 6L25 15M16 6V26M16 26Q4 26 4 17Q13 18 16 26Q19 18 28 17Q28 26 16 26Z" /></svg>
    </a>
  )
}

export function Page() {
  const content = useContent()
  const layout = useLayout()
  const bar = useRef<HTMLDivElement>(null)
  const shown = layout.filter((section) => section.visible && sectionRegistry[section.type])
  usePageMotion(bar, shown.map((s) => s.id).join())

  /* The sections render after the browser has already looked for the #fragment,
     so a shared link such as /#rsvp has to be scrolled to here. */
  useEffect(() => {
    const id = location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])

  useEffect(() => {
    document.title = content.seo.title
    document.querySelector('meta[name=description]')?.setAttribute('content', content.seo.description)
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', content.seo.ogTitle)
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', content.seo.ogDescription)
  }, [content.seo])

  return (
    <>
      <a className="skip" href="#main">{content.ui.skipToContent}</a>
      <div className="reading-progress" aria-hidden="true" ref={bar} />
      <Masthead />
      <main id="main">
        {shown.map(({ id, type }) => {
          const Section = sectionRegistry[type]
          return <Section key={id} />
        })}
      </main>
      <ToTop />
      <PaintedSection as="footer" className="site-footer">
        <a className="wordmark" href="#top">{content.brand.monogram[0]} <i>&amp;</i> {content.brand.monogram[1]}</a>
        <p>{content.footer.dateLine}</p>
        <a href="#top">{content.footer.topLabel} ↑</a>
      </PaintedSection>
    </>
  )
}
