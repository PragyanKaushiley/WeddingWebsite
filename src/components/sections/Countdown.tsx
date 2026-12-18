import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Card } from '@/components/ui/card'
import { Reveal } from '@/components/motion/Reveal'
import { site } from '@/config/site'
import { useApp } from '@/providers/AppProviders'

function parts(target: Date) {
  const ms = Math.max(0, target.getTime() - Date.now())
  return { ms, days: Math.floor(ms / 864e5), hours: Math.floor(ms / 36e5) % 24, mins: Math.floor(ms / 6e4) % 60, secs: Math.floor(ms / 1e3) % 60 }
}

export function Countdown() {
  const { t, lang } = useApp()
  const [now, setNow] = useState(() => parts(site.date))
  useEffect(() => {
    const id = setInterval(() => setNow(parts(site.date)), 1000)
    return () => clearInterval(id)
  }, [])
  const fmt = useMemo(() => new Intl.NumberFormat(lang === 'hi' ? 'hi-IN-u-nu-deva' : 'en-IN', { minimumIntegerDigits: 2, useGrouping: false }), [lang])
  const cells = [
    ['days', now.days], ['hours', now.hours], ['mins', now.mins], ['secs', now.secs],
  ] as const

  return (
    <section aria-label={t.countdown.title} className="bg-deep px-4 pb-12 pt-4 sm:px-6">
      <Reveal className="mx-auto max-w-3xl text-center">
        <p className="eyebrow mb-5 text-gold">{now.ms === 0 ? t.countdown.done : t.countdown.title}</p>
        <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
          {cells.map(([k, v], i) => (
            <Card key={k} className="min-w-0 animate-in fade-in zoom-in-90 fill-mode-both gap-1 overflow-hidden rounded-2xl border-gold/30 bg-card/60 py-4 backdrop-blur duration-700" style={{ animationDelay: `${i * 120}ms` }}>
              <div className="relative h-11 overflow-hidden sm:h-16">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={v}
                    initial={{ y: '70%', opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: '-70%', opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="absolute inset-0 flex items-center justify-center font-serif text-4xl tabular-nums sm:text-6xl"
                  >{fmt.format(v)}</motion.div>
                </AnimatePresence>
              </div>
              <p className="eyebrow text-[0.6rem] text-muted-foreground sm:text-xs">{t.countdown[k]}</p>
            </Card>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
