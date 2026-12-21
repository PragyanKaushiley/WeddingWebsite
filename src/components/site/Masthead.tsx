import { useContent } from '@/content/ContentProvider'
import { useMotion } from './motion'

export function Masthead() {
  const { brand, nav, ui } = useContent()
  const { paused, toggle } = useMotion()
  const label = paused ? ui.resumeMotion : ui.pauseMotion
  return (
    <header className="masthead">
      <a className="wordmark" href="#top" aria-label={brand.homeLabel}>{brand.monogram[0]} <i>&amp;</i> {brand.monogram[1]}</a>
      <nav aria-label={ui.mainNav}>
        {nav.map((item) => <a key={item.href} href={item.href} className={item.cta ? 'nav-rsvp' : undefined}>{item.label}</a>)}
      </nav>
      <button className="motion-toggle" type="button" aria-pressed={paused} aria-label={label} title={label} onClick={toggle}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path className="pause" d="M7 4v12M13 4v12" stroke="currentColor" strokeWidth="2" />
          <path className="play" fill="currentColor" d="M6 3L16 10L6 17Z" />
        </svg>
      </button>
    </header>
  )
}
