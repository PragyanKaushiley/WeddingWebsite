import { useEffect, useRef, useState } from 'react'
import { useContent } from '@/content/ContentProvider'
import gulabiBagh from '@/assets/gulabi-bagh-stage.webp'
import { Petals, useMotion } from './motion'
import { PaintedSection } from './PaintedSection'

export function Invitation() {
  const c = useContent().invitation
  const { paused } = useMotion()
  const window_ = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const bloom = inView && !paused

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(window_.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <PaintedSection className="invitation" id="invitation" aria-labelledby="invitation-title">
      <div className="invitation-grid wrap">
        <div className="invitation-copy reveal">
          <svg className="bloom" aria-hidden="true"><use href="#lotus" /></svg>
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 id="invitation-title">{c.title} <em>{c.titleAccent}</em></h2>
          {c.paragraphs.map((text) => <p key={text}>{text}</p>)}
          <a className="text-link" href={c.link.href}>{c.link.label} <span aria-hidden="true">↓</span></a>
        </div>
        <figure className="garden-plate reveal">
          <div className={bloom ? 'painting-window pavilion-bloom' : 'painting-window'} ref={window_}>
            <img src={gulabiBagh} alt={c.imageAlt} width={1122} height={1402} loading="lazy" />
            <div className="pavilion-shimmer" aria-hidden="true" />
            <div className="pavilion-petals" aria-hidden="true">{bloom && <Petals count={19} />}</div>
          </div>
        </figure>
      </div>
    </PaintedSection>
  )
}
