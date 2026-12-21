import { useEffect, useState } from 'react'
import { useContent } from '@/content/ContentProvider'

const DAY = 86400000

export function Countdown() {
  const { countdown } = useContent()
  const target = Date.parse(countdown.target)
  const [ms, setMs] = useState(() => target - Date.now())

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function tick() {
      clearTimeout(timer)
      if (document.hidden) return
      const left = target - Date.now()
      setMs(left)
      if (left <= -DAY) return
      timer = setTimeout(tick, left <= 0 ? DAY + left + 10 : (left % 1000 || 1000) + 5)
    }
    document.addEventListener('visibilitychange', tick)
    addEventListener('pageshow', tick)
    tick()
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
      removeEventListener('pageshow', tick)
    }
  }, [target])

  const sec = Math.max(0, Math.ceil(ms / 1000))
  const today = ms <= 0 && ms > -DAY
  const values = [Math.floor(sec / 86400), Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, sec % 60]

  return (
    <section className="countdown" aria-labelledby="clock-title" hidden={ms <= -DAY}>
      <div className="clock-ornament" aria-hidden="true"><svg className="icon"><use href="#lotus" /></svg></div>
      <h2 id="clock-title">{today ? countdown.doneTitle : <>{countdown.title} <em>{countdown.titleAccent}</em></>}</h2>
      <div className="clock" role="timer" aria-live="off" hidden={today}>
        {countdown.units.map((unit, i) => <div key={unit}><b>{String(values[i]).padStart(2, '0')}</b>{unit}</div>)}
      </div>
    </section>
  )
}
