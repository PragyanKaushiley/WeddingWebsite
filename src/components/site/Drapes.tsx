import { useContext, useEffect, useState } from 'react'
import { useContent } from '@/content/ContentProvider'
import { IntroContext } from './motion'

const leaves = Array.from({ length: 24 }, (_, i) => i * 15)

/** Curtain intro. Shown only on a fresh visit with motion allowed; the engine in src/engine/drapes.ts animates it. */
export function Drapes() {
  const ref = useContext(IntroContext)
  const { brand, ui } = useContent()
  const [hiddenAtStart] = useState(() => Boolean(location.hash) || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden)

  useEffect(() => {
    const el = ref.current
    if (!el || el.hidden) return
    el.onclick = () => { el.hidden = true }
    const timer = setTimeout(() => { if (!el.hidden) el.click() }, 5200)
    return () => clearTimeout(timer)
  }, [ref])

  return (
    <div id="drapes" ref={ref} hidden={hiddenAtStart}>
      <canvas aria-hidden="true" />
      <div className="crest" aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <defs>
            <linearGradient id="foil" x2="1" y2="1">
              <stop stopColor="#a4672a" /><stop offset=".35" stopColor="#ffeda1" /><stop offset=".62" stopColor="#d89b48" /><stop offset=".87" stopColor="#fff0a6" /><stop offset="1" stopColor="#b27337" />
            </linearGradient>
            <g id="leaf">
              <path d="M100 6Q85 25 100 34Q115 25 100 6ZM100 13Q94 22 100 27Q106 22 100 13" fill="url(#foil)" fillRule="evenodd" />
              <circle cx="111" cy="21" r="2.2" fill="url(#foil)" />
            </g>
          </defs>
          <circle cx="100" cy="100" r="98" fill="#650b21" stroke="url(#foil)" strokeWidth="2" />
          <circle cx="100" cy="100" r="94" fill="none" stroke="#edbc64" strokeDasharray="1 3" />
          {leaves.map((angle) => <use key={angle} href="#leaf" transform={`rotate(${angle} 100 100)`} />)}
          <circle cx="100" cy="100" r="65" fill="#5b0b1f" stroke="url(#foil)" strokeWidth="2" />
          <circle cx="100" cy="100" r="61" stroke="#d5a259" strokeWidth=".8" fill="none" />
          <path d="M100 47l4 9-4 9-4-9ZM100 135l4 9-4 9-4-9Z" fill="url(#foil)" />
        </svg>
        <span>{brand.monogram[0]}<i>&amp;</i>{brand.monogram[1]}</span>
      </div>
      <button type="button" className="skip-intro">{ui.skipIntro} <span aria-hidden="true">↗</span></button>
    </div>
  )
}
