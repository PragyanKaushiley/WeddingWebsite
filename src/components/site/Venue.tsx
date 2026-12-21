import { useContent } from '@/content/ContentProvider'
import paintedGarden from '@/assets/painted-garden.webp'
import { PaintedSection } from './PaintedSection'
import { Rich } from './Rich'

export function Venue() {
  const c = useContent().venue
  const { brand } = useContent()
  const air = c.airports
  return (
    <PaintedSection className="venue" id="venue" aria-labelledby="venue-title">
      <div className="wrap venue-grid">
        <div className="venue-picture reveal">
          <img src={paintedGarden} width={1536} height={1024} alt={c.imageAlt} loading="lazy" />
          <span className="venue-seal" aria-hidden="true"><span>{brand.monogram[0]} <i>&amp;</i> {brand.monogram[1]}</span></span>
        </div>
        <div className="venue-copy reveal">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 id="venue-title">{c.title} <em>{c.titleAccent}</em></h2>
          <p>{c.addressLines[0]}<br />{c.addressLines[1]}</p>
          <div className="venue-actions">
            <a className="button" href={c.mapsButton.href} target="_blank" rel="noopener noreferrer">{c.mapsButton.label} <span>↗</span></a>
            <a className="text-link" href={c.calendarLink.href} download={c.calendarLink.filename}>{c.calendarLink.label} <span>↓</span></a>
          </div>
          <p className="venue-note">{c.note}</p>
          <a className="small-link" href={c.websiteLink.href} target="_blank" rel="noopener noreferrer">{c.websiteLink.label} ↗</a>
        </div>
      </div>
      <section className="wrap airport-travel" aria-labelledby="airport-title">
        <h3 id="airport-title">{air.title}</h3>
        <p>{air.intro}</p>
        <div className="airport-grid">
          {air.items.map((a) => (
            <details className="airport-card" key={a.code}>
              <summary>
                <span className="airport-code">{a.code}</span>
                <span className="airport-name">{a.name}</span>
                <span className="airport-time">{a.travelTime}</span>
                <span className="airport-plus" aria-hidden="true">+</span>
              </summary>
              <div className="airport-details">
                <dl>
                  <dt>Car</dt><dd><Rich parts={a.car} /></dd>
                  <dt>Train</dt><dd><Rich parts={a.train} /></dd>
                  <dt>Bus</dt><dd><Rich parts={a.bus} /></dd>
                </dl>
                <a className="text-link" href={a.directions.href}>{a.directions.label} <span aria-hidden="true">↗</span></a>
              </div>
            </details>
          ))}
        </div>
        <p className="airport-note">{air.note}<a href={air.noteLink.href}>{air.noteLink.label}</a>.</p>
      </section>
    </PaintedSection>
  )
}
