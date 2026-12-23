import { useState, type CSSProperties } from 'react'

type Vars = CSSProperties & Record<`--${string}`, string>

/** The site's rose petals bursting from behind the popup, like confetti. */
export function Celebration() {
  const [bits] = useState(() =>
    Array.from({ length: 96 }, (_, i) => {
      // Two waves, each fanned evenly from left to right.
      const spread = ((i % 48) + Math.random()) / 48 - 0.5
      return {
        '--x': spread * 115 + 'vmin',
        '--up': -(12 + Math.random() * 34) * (1 - Math.abs(spread) * 0.5) + 'vmin',
        '--end': 30 + Math.random() * 45 + 'vmin',
        '--spin': (Math.random() * 720 - 360).toFixed(0) + 'deg',
        '--size': (0.75 + Math.random() * 0.7).toFixed(2),
        '--delay': (i < 48 ? 0.1 : 0.75) + Math.random() * 0.15 + 's',
        '--time': 2.3 + Math.random() * 0.9 + 's',
      } as Vars
    }),
  )
  return (
    <div className="celebration" aria-hidden="true">
      <div className="celebration-burst">
        <span className="celebration-rays" />
        {bits.map((style, i) => <i key={i} className="petal bit" style={style} />)}
      </div>
    </div>
  )
}
