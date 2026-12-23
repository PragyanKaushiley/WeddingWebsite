import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'

/* ------------------------------------------------------------------ motion preference */

interface MotionState {
  /** True when motion is off, either by the visitor's toggle or their OS reduced-motion setting */
  paused: boolean
  toggle: () => void
}

const MotionContext = createContext<MotionState>({ paused: false, toggle: () => {} })
export const useMotion = () => useContext(MotionContext)

export function MotionProvider({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const on = (event: MediaQueryListEvent) => setPaused(event.matches)
    reduced.addEventListener('change', on)
    return () => reduced.removeEventListener('change', on)
  }, [])
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('js')
    root.classList.toggle('still', paused)
  }, [paused])
  return <MotionContext.Provider value={{ paused, toggle: () => setPaused((p) => !p) }}>{children}</MotionContext.Provider>
}

/** Lets the portrait start the curtain intro once its artwork is ready. */
export const IntroContext = createContext<RefObject<HTMLDivElement | null>>({ current: null })

/* ------------------------------------------------------------------ petals / fireflies */

type Vars = CSSProperties & Record<`--${string}`, string>

/**
 * Falling petals. Randomised once per mount; remount (change `key`) for a fresh fall.
 * `shower` follows the couple's throw and stays to their sides, clear of faces and hands.
 */
export function Petals({ count, cycle = false, shower = false }: { count: number; cycle?: boolean; shower?: boolean }) {
  const [petals] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      const x = (i + Math.random()) / count
      const edge = x < 0.5 ? x * 0.56 : 1 - (1 - x) * 0.56
      const side = x < 0.5 ? 0.055 + x * 0.57 : 1 - (0.055 + (1 - x) * 0.57)
      return {
        '--left': (cycle ? edge : shower ? side : x) * 100 + '%',
        '--delay': (cycle ? -Math.random() * 14 : shower ? 1.06 + Math.random() * 0.83 : Math.random() * 1.45) + 's',
        '--duration': (cycle ? 9 + Math.random() * 6 : shower ? 2.02 + Math.random() * 0.53 : 2.2 + Math.random() * 0.55) + 's',
        '--breeze': (10 + Math.random() * 34) * (i % 2 ? -1 : 1) + 'px',
        '--spin': Math.random() * 350 + 180 + 'deg',
      } as Vars
    }),
  )
  return <>{petals.map((style, i) => <i key={i} className="petal" style={style} />)}</>
}

export function Fireflies({ count = 16 }: { count?: number }) {
  const [lights] = useState(() =>
    Array.from({ length: count }, () => ({ left: Math.random() * 100 + '%', top: Math.random() * 100 + '%', animationDelay: '-' + Math.random() * 9 + 's' })),
  )
  return <>{lights.map((style, i) => <i key={i} style={style} />)}</>
}

/* ------------------------------------------------------------------ page-wide scroll motion */

const clamp = (t: number) => Math.max(0, Math.min(1, t))

/**
 * Reading-progress bar, per-section scroll progress and brush sweep, reveal-on-scroll
 * and pausing of off-screen animation. `layoutKey` re-runs it when the section list changes.
 */
export function usePageMotion(bar: RefObject<HTMLElement | null>, layoutKey: string) {
  const { paused } = useMotion()
  const pausedRef = useRef(paused)
  const scheduleRef = useRef<() => void>(() => {})

  useEffect(() => {
    pausedRef.current = paused
    scheduleRef.current()
  }, [paused])

  useEffect(() => {
    const root = document.documentElement
    const sections = [...document.querySelectorAll<HTMLElement>('.painted-section')]
    let job = 0
    function update() {
      job = 0
      const h = innerHeight
      const range = root.scrollHeight - h
      const positions = pausedRef.current ? [] : sections.map((section) => section.getBoundingClientRect())
      if (bar.current) bar.current.style.transform = 'scaleX(' + clamp(scrollY / Math.max(1, range)) + ')'
      if (pausedRef.current) return
      positions.forEach(({ top, bottom, height }, i) => {
        if (bottom < 0 || top > h) return
        const section = sections[i]
        const progress = clamp((h - top) / (h + height))
        if (section.matches('.hero, .invitation, .garden-interlude')) section.style.setProperty('--section-progress', progress.toFixed(4))
        // How much of the section has left through the top of the screen, for the hero's layers.
        section.style.setProperty('--scrolled', clamp(-top / height).toFixed(4))
        if (!i) return
        const entry = clamp(1 - top / h)
        const sweep = entry * entry * (3 - 2 * entry)
        section.style.setProperty('--brush-offset', (i % 2 ? 1 : -1) * (45 - 85 * sweep) + '%')
        section.style.setProperty('--brush-strength', Math.pow(Math.sin(Math.PI * sweep), 2).toFixed(3))
      })
    }
    const schedule = () => { if (!job) job = requestAnimationFrame(update) }
    scheduleRef.current = schedule
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    const resize = window.ResizeObserver ? new ResizeObserver(schedule) : null
    resize?.observe(document.body)

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (target.matches('.reveal')) {
          if (isIntersecting) {
            target.classList.add('visible')
            observer.unobserve(target)
          }
        } else target.classList.toggle('offstage', !isIntersecting)
      }
    })
    ;[...sections, ...document.querySelectorAll('.reveal')].forEach((el) => observer.observe(el))
    schedule()

    return () => {
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
      resize?.disconnect()
      observer.disconnect()
      cancelAnimationFrame(job)
      scheduleRef.current = () => {}
    }
  }, [bar, layoutKey])
}
