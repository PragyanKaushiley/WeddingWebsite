import { useContent } from '@/content/ContentProvider'
import { Fireflies } from './motion'
import { PaintedSection } from './PaintedSection'

export function Interlude() {
  const c = useContent().interlude
  return (
    <PaintedSection className="garden-interlude" aria-label={c.ariaLabel}>
      <div className="interlude-art" aria-hidden="true" />
      <div className="interlude-veil" aria-hidden="true" />
      <p className="reveal">{c.line}<br /><em>{c.accent}</em></p>
      <div className="fireflies" aria-hidden="true"><Fireflies count={16} /></div>
    </PaintedSection>
  )
}
