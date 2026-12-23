import { useContent } from '@/content'
import { PaintedSection } from './PaintedSection'

/** Two rings between two sprigs, under the day of the Sagai. Wide screens only. */
function Rings() {
  return (
    <svg className="betrothal" viewBox="0 0 320 142" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <defs>
        <g id="twig">
          <path d="M158 113C126 119 95 109 72 82S41 53 21 55M99 104Q68 93 49 105M83 93Q73 78 73 62M58 66Q47 73 32 70M52 62Q47 47 37 40M101 104Q90 91 92 79" />
          <path d="M44 59Q28 64 20 53Q35 46 44 59ZM48 50Q33 48 30 31Q46 35 48 50ZM44 70Q31 80 21 67Q30 63 44 70ZM75 69Q62 57 75 44Q81 59 75 69ZM83 93Q65 91 60 77Q75 79 83 93ZM72 100Q54 117 39 106Q51 96 72 100ZM92 88Q102 74 94 65Q86 74 92 88ZM116 111Q102 123 81 117Q97 106 116 111Z" />
          <path d="M123 113Q112 108 110 96Q125 100 123 113ZM131 115Q149 113 151 128Q136 128 131 115Z" />
          <circle cx="61" cy="46" r="2.6" /><circle cx="32" cy="91" r="2" /><circle cx="67" cy="112" r="2" /><circle cx="123" cy="120" r="2" />
        </g>
      </defs>
      <use href="#twig" /><use href="#twig" transform="translate(320 0) scale(-1 1)" />
      <g strokeWidth="1.9" transform="rotate(-12 160 65)">
        <circle cx="142" cy="63" r="29" /><circle cx="142" cy="63" r="25" />
        <path d="M123 42L116 32L120 26H132L136 32L134 36M116 32H136M120 26L125 32L127 39M132 26L129 32L130 37" />
        <circle cx="179" cy="70" r="29" /><circle cx="179" cy="70" r="25" />
      </g>
      <path d="M179 15q0 11-9 11q9 0 9 11q0-11 9-11q-9 0-9-11ZM200 24v9m-4-5h8" />
    </svg>
  )
}

export function Celebrations() {
  const c = useContent().celebrations
  return (
    <PaintedSection className="celebrations" id="celebrations" aria-labelledby="celebrations-title">
      <div className="wrap schedule-layout">
        <div className="schedule-heading reveal">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 id="celebrations-title">{c.title} <em>{c.titleAccent}</em></h2>
          <p>{c.intro} <span className="time-zone">{c.timeZone}</span></p>
        </div>
        <div className="schedule-columns">
          {c.days.map((day, i) => (
            <div className="day reveal" key={day.date}>
              <div className="day-heading">
                <span className="day-number" aria-hidden="true">{day.number}</span>
                <div>
                  <p className="eyebrow"><time dateTime={day.date}>{day.dateLabel}</time></p>
                  <h3>{day.title}</h3>
                </div>
              </div>
              <ol>
                {day.events.map((event) => (
                  <li key={event.at}>
                    <time className="event-time" dateTime={event.at}>{event.time}</time>
                    <div>
                      <h4>{event.name}</h4>
                      <p>{event.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {i === 0 && <Rings />}
            </div>
          ))}
        </div>
      </div>
    </PaintedSection>
  )
}
