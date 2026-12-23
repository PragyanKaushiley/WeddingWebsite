import { useState, type CSSProperties } from 'react'
import { Petals } from './motion'

type Vars = CSSProperties & Record<`--${string}`, string>
const kinds = ['rose', 'marigold', 'blush', 'spark'] as const

/** Petals and gold sparkles bursting from behind the popup, then a short shower of petals. */
export function Celebration() {
  const [bits] = useState(() =>
    Array.from({ length: 72 }, (_, i) => {
      // Two waves, each fanned evenly from left to right.
      const spread = ((i % 36) + Math.random()) / 36 - 0.5
      return {
        kind: kinds[i % kinds.length],
        style: {
          '--x': spread * 115 + 'vmin',
          '--up': -(12 + Math.random() * 34) * (1 - Math.abs(spread) * 0.5) + 'vmin',
          '--end': 30 + Math.random() * 45 + 'vmin',
          '--spin': (Math.random() * 720 - 360).toFixed(0) + 'deg',
          '--size': (0.75 + Math.random() * 0.7).toFixed(2),
          '--delay': (i < 36 ? 0.1 : 0.75) + Math.random() * 0.15 + 's',
          '--time': 2.3 + Math.random() * 0.9 + 's',
        } as Vars,
      }
    }),
  )
  return (
    <div className="celebration" aria-hidden="true">
      <div className="celebration-rain"><Petals count={28} /></div>
      <div className="celebration-burst">
        <span className="celebration-rays" />
        {bits.map(({ kind, style }, i) => (
          <i key={i} className={'bit bit-' + kind} style={style}>
            {kind === 'spark' && <svg viewBox="0 0 32 32"><use href="#shine" /></svg>}
          </i>
        ))}
      </div>
    </div>
  )
}
