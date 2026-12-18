import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { DoorOpen } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Jasmine } from '@/components/Jasmine'
import { LangButton, ThemeButton } from '@/components/Controls'
import { useApp } from '@/providers/AppProviders'

export type SplashPhase = 'closed' | 'opening' | 'done'
const KEY = 'splash-seen'
const EASE = [0.77, 0, 0.175, 1] as const

export function initialPhase(): SplashPhase {
  try { if (sessionStorage.getItem(KEY) || location.hash.length > 1) return 'done' } catch { /* private mode */ }
  return 'closed'
}

/** Two ornate doors close over the page; "Open the doors" swings them apart while the hero eases into focus. */
export function Splash({ phase, onOpen, onDone }: { phase: SplashPhase; onOpen: () => void; onDone: () => void }) {
  const { t } = useApp()
  const reduced = useReducedMotion() ?? false
  const [ready, setReady] = useState(false)
  const opening = phase === 'opening'

  useEffect(() => {
    if (phase === 'done') return
    const root = document.documentElement
    const prev = root.style.overflow
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = prev }
  }, [phase])
  useEffect(() => {
    if (phase !== 'closed') return
    // Escape, scrolling keys, mouse wheel or an upward swipe all open the doors.
    let startY = 0
    const key = (e: KeyboardEvent) => { if (['Escape', 'ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && !(e.target instanceof HTMLButtonElement && e.key === ' ')) open() }
    const wheel = (e: WheelEvent) => { if (e.deltaY > 4) open() }
    const start = (e: TouchEvent) => { startY = e.touches[0].clientY }
    const move = (e: TouchEvent) => { if (startY - e.touches[0].clientY > 24) open() }
    window.addEventListener('keydown', key)
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchmove', move)
    }
  }, [phase])
  useEffect(() => { const id = setTimeout(() => setReady(true), 50); return () => clearTimeout(id) }, [])

  const open = () => {
    try { sessionStorage.setItem(KEY, '1') } catch { /* ignore */ }
    onOpen()
  }

  const door = (side: 'left' | 'right') => {
    const left = side === 'left'
    return (
      <motion.div
        aria-hidden
        className="door absolute inset-y-0 w-1/2 bg-deep"
        style={{ [left ? 'left' : 'right']: 0, transformOrigin: left ? 'left center' : 'right center', backfaceVisibility: 'hidden' }}
        initial={false}
        animate={opening ? (reduced ? { opacity: 0 } : { rotateY: left ? -112 : 112, opacity: [1, 1, 0.9, 0] }) : { rotateY: 0, opacity: 1 }}
        transition={{ duration: reduced ? 0.5 : 1.7, ease: EASE, times: reduced ? undefined : [0, 0.6, 0.85, 1] }}
        onAnimationComplete={() => { if (opening && left) onDone() }}
      >
        <div className="absolute inset-[5%] border-2 border-gold/70 shadow-[inset_0_0_60px_#00000022]" style={{ borderRadius: left ? '100% 0 0 0 / 34% 0 0 0' : '0 100% 0 0 / 0 34% 0 0', borderRightWidth: left ? 1 : 2, borderLeftWidth: left ? 2 : 1 }}>
          <div className="absolute inset-[7px] border border-gold/40" style={{ borderRadius: 'inherit', backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 22px, color-mix(in oklab, var(--gold) 18%, transparent) 22px 23px), repeating-linear-gradient(-45deg, transparent 0 22px, color-mix(in oklab, var(--gold) 18%, transparent) 22px 23px)' }} />
        </div>
        <span className={`absolute top-[90%] size-4 rounded-full bg-gold shadow-[0_0_14px_var(--gold)] ${left ? 'right-3' : 'left-3'}`} />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/15" />
        <div className={`absolute inset-y-0 w-px bg-gold/60 ${left ? 'right-0' : 'left-0'}`} />
      </motion.div>
    )
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden [perspective:1700px]" role="dialog" aria-modal="true" aria-label={t.splash.eyebrow} style={{ pointerEvents: opening ? 'none' : 'auto' }}>
      {door('left')}
      {door('right')}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-1.5 transition-opacity duration-500" style={{ opacity: opening ? 0 : 1 }}>
        <LangButton /><ThemeButton />
      </div>
      <motion.div
        className="pointer-events-none absolute inset-0 z-10 grid place-items-center px-6 pb-4 pt-16 text-center"
        animate={{ opacity: opening ? 0 : 1, scale: opening ? 0.92 : 1 }}
        transition={{ duration: 0.6 }}
      >
        <div className="pointer-events-auto flex max-h-[82svh] w-[min(80vw,24rem)] flex-col items-center overflow-y-auto rounded-t-[999px] rounded-b-3xl border-2 border-gold/70 bg-deep px-6 pb-9 pt-16 shadow-[0_20px_70px_#0008,0_0_0_8px_color-mix(in_oklab,var(--deep)_80%,transparent)]">
          {ready && (
            <>
              <Jasmine className="animate-in fade-in zoom-in-50 fill-mode-both mb-5 size-16 text-gold duration-1000" />
              <Badge variant="outline" className="eyebrow animate-in fade-in slide-in-from-bottom-3 fill-mode-both mb-5 border-gold/60 px-3 py-1 text-gold delay-300 duration-700">{t.splash.eyebrow}</Badge>
              <p className="font-serif text-[clamp(2.8rem,13vw,5.5rem)] leading-[1] tracking-[-0.04em]">
                <span className="animate-in fade-in slide-in-from-bottom-6 fill-mode-both block delay-500 duration-1000">{t.hero.one}</span>
                <span className="animate-in fade-in zoom-in-75 fill-mode-both my-1 block text-[0.5em] italic text-gold delay-700 duration-1000">{t.hero.and}</span>
                <span className="animate-in fade-in slide-in-from-bottom-6 fill-mode-both block delay-[900ms] duration-1000">{t.hero.two}</span>
              </p>
              <p className="eyebrow animate-in fade-in fill-mode-both mt-5 text-muted-foreground delay-[1200ms] duration-1000">{t.hero.date}</p>
              <Button size="lg" onClick={open} autoFocus className="animate-in fade-in slide-in-from-bottom-4 fill-mode-both mt-9 h-12 gap-2 rounded-full px-8 delay-[1500ms] duration-700">
                <DoorOpen className="size-4" aria-hidden />{t.splash.enter}
              </Button>
              <p className="animate-in fade-in fill-mode-both mt-3 text-xs text-muted-foreground delay-[2000ms] duration-1000">{t.splash.hint}</p>
            </>
          )}
        </div>
      </motion.div>
    </div>
  )
}
