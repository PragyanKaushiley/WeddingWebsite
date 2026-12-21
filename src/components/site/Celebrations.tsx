import { useContent } from '@/content/ContentProvider'
import { PaintedSection } from './PaintedSection'

export function Celebrations() {
  const c = useContent().celebrations
  return (
    <PaintedSection className="celebrations" id="celebrations" aria-labelledby="celebrations-title">
      <div className="wrap schedule-layout">
        <div className="schedule-heading reveal">
          <p className="eyebrow">{c.eyebrow}</p>
          <h2 id="celebrations-title">{c.title} <em>{c.titleAccent}</em></h2>
          <p>{c.intro}</p>
        </div>
        <div className="schedule-columns">
          {c.days.map((day) => (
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
            </div>
          ))}
        </div>
      </div>
    </PaintedSection>
  )
}
