import { useEffect, useState } from 'react'

function parts(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now())
  return [
    ['days', Math.floor(ms / 864e5)],
    ['hours', Math.floor(ms / 36e5) % 24],
    ['mins', Math.floor(ms / 6e4) % 60],
    ['secs', Math.floor(ms / 1e3) % 60],
  ] as const
}

export function Countdown({ target }: { target: Date }) {
  const [t, setT] = useState(() => parts(target))
  useEffect(() => {
    const id = setInterval(() => setT(parts(target)), 1000)
    return () => clearInterval(id)
  }, [target])
  return (
    <div className="flex justify-center gap-6 md:gap-10">
      {t.map(([label, v]) => (
        <div key={label} className="w-14 md:w-20">
          <div className="font-serif text-4xl leading-none tabular-nums md:text-5xl">{String(v).padStart(2, '0')}</div>
          <div className="mt-1 text-xs uppercase tracking-widest text-muted-foreground">{label}</div>
        </div>
      ))}
    </div>
  )
}
