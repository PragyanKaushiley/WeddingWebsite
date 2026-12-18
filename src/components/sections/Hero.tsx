import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { ChevronDown, Flower2, Moon, Pause, Play, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Jasmine } from '@/components/Jasmine'
import { useApp } from '@/providers/AppProviders'
import { cn } from '@/lib/utils'
import courtyard from '@/assets/courtyard.webp'
import courtyardMobile from '@/assets/courtyard-mobile.webp'
import courtyardDay from '@/assets/courtyard-day.webp'
import courtyardDayMobile from '@/assets/courtyard-day-mobile.webp'
import cast from '@/assets/cast.webp'
import blessAtlas from '@/assets/scene-bless.webp'
import flowersAtlas from '@/assets/scene-flowers.webp'
import twirlAtlas from '@/assets/scene-twirl.webp'

type SceneId = 'bless' | 'flowers' | 'twirl'
type Action = 'rest' | SceneId
type Status = 'idle' | 'loading' | 'failed' | SceneId

interface Scene { atlas: string; frames: [number, number][]; still: number; duration: number }
// Frame index → [atlas cell, start time in ms]. Cells are 600×400 in a 2×2 atlas.
const SCENES: Record<SceneId, Scene> = {
  bless: { atlas: blessAtlas, frames: [[0, 0], [1, 430], [2, 890], [3, 1520], [2, 2900], [1, 3490], [0, 3800]], still: 3, duration: 4000 },
  flowers: { atlas: flowersAtlas, frames: [[0, 0], [1, 370], [2, 780], [3, 1350], [2, 2750], [1, 3500], [0, 4100]], still: 3, duration: 4400 },
  twirl: { atlas: twirlAtlas, frames: [[0, 0], [1, 680], [2, 1040], [3, 1460], [0, 2090], [1, 2500], [2, 2840], [3, 3310]], still: 3, duration: 4200 },
}
const SCENE_ICON = { bless: Sparkles, flowers: Flower2, twirl: Moon } as const

const FIREFLIES: [number, number, number][] = [[22, 42, -2], [29, 65, -4], [35, 49, -1], [70, 55, -5], [81, 38, -2.5], [77, 72, -1.5], [47, 60, -3.5], [55, 49, -4.5]]
const PETALS = Array.from({ length: 42 }, (_, i) => ({
  x: 18 + ((i * 31) % 65), still: 38 + ((i * 13) % 53), drift: ((i * 47) % 112) - 56, spin: 180 + ((i * 31) % 360), size: (i % 8) + 5, dur: 2.1 + (i % 8) / 10, delay: i * 25,
}))

export function Hero() {
  const { t, lang } = useApp()
  const reduced = useReducedMotion() ?? false
  const [action, setAction] = useState<Action>('rest')
  const [status, setStatus] = useState<Status>('idle')
  const [paused, setPaused] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sprites = useRef(new Map<SceneId, Promise<HTMLImageElement>>())
  const raf = useRef(0)
  const timer = useRef<number>(0)
  const playback = useRef(0)
  const ambient = !reduced && !paused

  const loadSprite = useCallback((id: SceneId) => {
    let p = sprites.current.get(id)
    if (!p) {
      const img = new Image()
      img.src = SCENES[id].atlas
      p = img.decode().then(() => img)
      sprites.current.set(id, p)
      p.catch(() => sprites.current.delete(id))
    }
    return p
  }, [])

  const reset = useCallback(() => {
    cancelAnimationFrame(raf.current)
    clearTimeout(timer.current)
    setAction('rest')
  }, [])

  const play = useCallback(async (id: SceneId) => {
    const req = ++playback.current
    reset()
    setStatus('loading')
    try {
      const sprite = await loadSprite(id)
      if (req !== playback.current) return
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return
      const scene = SCENES[id]
      const draw = (frame: number, alpha = 1) => {
        ctx.globalAlpha = alpha
        ctx.drawImage(sprite, (frame % 2) * canvas.width, Math.floor(frame / 2) * canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      draw(reduced ? scene.still : scene.frames[0][0])
      stageRef.current?.style.setProperty('--stage-h', `${stageRef.current.offsetHeight}px`)
      setAction(id)
      setStatus(id)
      if (reduced) return
      let start: number | undefined
      let index = 0
      const tick = (now: number) => {
        start ??= now
        const elapsed = now - start
        const frames = scene.frames
        while (index + 1 < frames.length && elapsed >= frames[index + 1][1]) index++
        const next = frames[index + 1]
        const blend = next ? Math.max(0, 1 - (next[1] - elapsed) / 115) : 0
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.globalCompositeOperation = 'source-over'
        draw(frames[index][0], 1 - blend)
        if (blend) { ctx.globalCompositeOperation = 'lighter'; draw(next[0], blend) }
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
        if (next) raf.current = requestAnimationFrame(tick)
      }
      raf.current = requestAnimationFrame(tick)
      timer.current = window.setTimeout(() => { reset(); setStatus('idle') }, scene.duration)
    } catch {
      if (req === playback.current) setStatus('failed')
    }
  }, [loadSprite, reduced, reset])

  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(timer.current) }, [])

  const caption = useMemo(() => {
    if (status === 'idle') return t.hero.idle
    if (status === 'loading') return t.hero.loading
    if (status === 'failed') return t.hero.failed
    return t.hero.scenes[status].caption
  }, [status, t])

  const names = [t.hero.one, t.hero.and, t.hero.two]
  const entrance = 'animate-in fade-in slide-in-from-bottom-6 fill-mode-both duration-1000'

  return (
    <section id="home" aria-labelledby="couple" className="bg-deep pt-14">
      <div
        ref={stageRef}
        data-ambient={ambient ? 'playing' : 'paused'}
        data-action={action}
        className="stage relative isolate mx-auto aspect-[2/3] max-h-[calc(100svh-7.5rem)] w-full max-w-[1100px] overflow-hidden bg-[#dbe8f5] outline outline-1 -outline-offset-1 outline-[#c9a77c66] dark:bg-[#1b2851] dark:outline-[#ceb6e45c] min-[560px]:aspect-[3/2] min-[560px]:max-h-[calc(100svh-5rem)]"
      >
        <picture className="dark:hidden">
          <source media="(max-width: 559px)" srcSet={courtyardDayMobile} />
          <img src={courtyardDay} alt="" width={1400} height={933} fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        </picture>
        <picture className="not-dark:hidden">
          <source media="(max-width: 559px)" srcSet={courtyardMobile} />
          <img src={courtyard} alt="" width={1400} height={933} fetchPriority="high" className="absolute inset-0 size-full object-cover" />
        </picture>
        <div className="moon-halo not-dark:hidden" aria-hidden />
        <div className="sky-mist not-dark:hidden" aria-hidden />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_34%_at_50%_24%,#fffaf0b8,transparent),linear-gradient(0deg,#fff4e03d,transparent_18%)] dark:bg-[radial-gradient(ellipse_78%_35%_at_50%_25%,#08112bc4,transparent),linear-gradient(0deg,#0c132b4a,transparent_18%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[3] overflow-hidden">
          <div className="contents not-dark:hidden">{FIREFLIES.map(([x, y, d], i) => <span key={i} className="firefly" style={{ '--x': `${x}%`, '--y': `${y}%`, '--delay': `${d}s` } as React.CSSProperties} />)}
          <span className="shooting-star" style={{ '--sx': '58%', '--sy': '18%', '--sd': '1s' } as React.CSSProperties} />
          <span className="shooting-star" style={{ '--sx': '22%', '--sy': '35%', '--sd': '10s' } as React.CSSProperties} />
          </div>
          {[[12, 57, -2], [23, 77, -6], [35, 45, -5], [69, 53, -8], [83, 69, -11], [86, 38, -4]].map(([x, y, d], i) => (
            <span key={i} className="floating-petal" style={{ '--x': `${x}%`, '--y': `${y}%`, '--delay': `${d}s` } as React.CSSProperties} />
          ))}
          {action === 'flowers' && PETALS.map((p, i) => (
            <span key={i} className="petal" style={{ '--x': `${p.x}%`, '--still-y': `${p.still}%`, '--drift': `${p.drift}px`, '--spin': `${p.spin}deg`, '--size': `${p.size}px`, '--duration': `${p.dur}s`, animationDelay: `${p.delay}ms` } as React.CSSProperties} />
          ))}
        </div>

        <div className="absolute inset-x-0 top-[9%] z-[4] mx-auto w-[min(100%-1.5rem,1050px)] text-center text-[#2c1b2e] [text-shadow:0_1px_14px_#fffaf0,0_0_4px_#fffaf0aa] dark:text-[#fff6e9] dark:[text-shadow:0_2px_20px_#090e25,0_2px_5px_#090e25]">
          <p className={cn('eyebrow text-[#4a2a3d] dark:text-[#fff4e5]', entrance)}><span className="text-[#8a6a33] dark:text-[#f2cc96]" aria-hidden>✧</span> {t.hero.eyebrow} <span className="text-[#8a6a33] dark:text-[#f2cc96]" aria-hidden>✧</span></p>
          <h1 id="couple" aria-label={`${t.hero.one} ${t.hero.and} ${t.hero.two}`} className={cn('mt-3 font-serif font-normal leading-[0.98] tracking-[-0.04em]', lang === 'hi' ? 'text-[clamp(2.4rem,10.5vw,4.4rem)] min-[560px]:text-7xl' : 'text-[clamp(3rem,13vw,5rem)] min-[560px]:text-7xl lg:text-8xl')}>
            {names.map((w, i) => (
              <motion.span
                key={i}
                aria-hidden
                className={cn('inline-block', i === 1 && 'mx-[0.18em] text-[0.65em] italic text-[#804458] dark:text-[#f4d8f3]')}
                initial={reduced ? false : { opacity: 0, y: 24, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 1, delay: 0.2 + i * 0.18, ease: [0.22, 1, 0.36, 1] }}
              >{w}</motion.span>
            ))}
          </h1>
          <p className={cn('mt-2 font-serif text-[clamp(1.05rem,4.6vw,1.5rem)] italic delay-700', entrance)}>{t.hero.invite}</p>
          <p className={cn('eyebrow mt-3 font-semibold text-[#7a5a28] delay-1000 dark:text-[#f2cc96]', entrance)}>{t.hero.date}</p>
        </div>

        <div className="absolute bottom-[3%] left-1/2 z-[2] aspect-[3/2] w-[96%] max-w-[600px] -translate-x-1/2 animate-in fade-in slide-in-from-bottom-10 fill-mode-both delay-500 duration-1000 min-[560px]:w-[58%]">
          <span aria-hidden className="absolute inset-x-[17%] bottom-[1%] h-[9%] rounded-full bg-[#4a2a3d40] blur-[11px] dark:bg-[#100f2d85]" />
          <img src={cast} alt={`${t.hero.one} ${t.hero.and} ${t.hero.two}`} width={600} height={400} className={cn('absolute inset-0 size-full object-contain object-bottom transition-opacity duration-200', action !== 'rest' && 'opacity-0')} />
          <canvas ref={canvasRef} width={600} height={400} aria-hidden className={cn('absolute inset-0 size-full object-contain transition-opacity duration-200', action === 'rest' ? 'opacity-0' : 'opacity-100')} />
          <span className="dance-lights" aria-hidden><i /><i /><i /></span>
          <button type="button" onClick={() => play('bless')} onPointerEnter={() => loadSprite('bless').catch(() => {})} aria-label={t.hero.scenes.bless.label} className="group absolute left-[19%] top-[9%] h-[86%] w-[25%]">
            <span className="absolute left-[-18px] top-[48%] grid size-11 place-items-center rounded-full border border-[#804458aa] bg-[#fffaf0d9] text-[#804458] shadow-[0_0_18px_#fff8] transition group-hover:scale-110 group-hover:bg-white dark:border-[#f2deffbd] dark:bg-[#111a34cc] dark:text-[#fff1d7] dark:shadow-[0_0_18px_#dcbafb50] dark:group-hover:bg-[#403157]"><Sparkles className="size-4" aria-hidden /></span>
          </button>
          <button type="button" onClick={() => play('flowers')} onPointerEnter={() => loadSprite('flowers').catch(() => {})} aria-label={t.hero.scenes.flowers.label} className="group absolute right-[14%] top-[9%] h-[86%] w-[41%]">
            <span className="absolute right-[-12px] top-[48%] grid size-11 place-items-center rounded-full border border-[#804458aa] bg-[#fffaf0d9] text-[#804458] shadow-[0_0_18px_#fff8] transition group-hover:scale-110 group-hover:bg-white dark:border-[#f2deffbd] dark:bg-[#111a34cc] dark:text-[#fff1d7] dark:shadow-[0_0_18px_#dcbafb50] dark:group-hover:bg-[#403157]"><Jasmine className="size-5" /></span>
          </button>
        </div>
        <div className="blessing-light" aria-hidden />
      </div>

      <div className="mx-auto flex max-w-[1100px] flex-col gap-4 px-4 py-5 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow text-primary">{t.hero.caption}</p>
            <p role="status" className="mt-1 min-h-[3.6rem] font-serif text-lg italic leading-snug text-muted-foreground">{caption}</p>
          </div>
          {!reduced && (
            <Button variant="ghost" size="sm" className="shrink-0 text-xs text-muted-foreground" onClick={() => setPaused((v) => !v)} aria-label={paused ? t.controls.resume : t.controls.pause}>
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            </Button>
          )}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {(Object.keys(SCENES) as SceneId[]).map((id) => {
            const Icon = SCENE_ICON[id]
            return (
              <Button key={id} variant="outline" size="sm" className="h-11 shrink-0 gap-2 rounded-full px-4" aria-pressed={action === id} onClick={() => play(id)} onPointerEnter={() => loadSprite(id).catch(() => {})}>
                <Icon className="size-4 text-gold" aria-hidden />{t.hero.scenes[id].label}
              </Button>
            )
          })}
        </div>
        <Button asChild size="lg" className="h-12 rounded-full">
          <a href="#invitation">{t.hero.read}<ChevronDown className="ml-1 size-4 animate-bounce motion-reduce:animate-none" /></a>
        </Button>
      </div>
    </section>
  )
}
