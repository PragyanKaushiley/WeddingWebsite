import { useContext, useEffect, useRef, useState } from 'react'
import { useContent } from '@/content/ContentProvider'
import { createPortrait } from '@/engine/portrait'
import { openDrapes } from '@/engine/drapes'
import { createGestures, type Gestures } from '@/engine/gestures'
import couplePoses from '@/assets/couple-poses.webp'
import coupleStill from '@/assets/couple-still.webp'
import { loadArtwork } from '@/lib/artwork'
import { IntroContext, Petals, useMotion } from './motion'
import { PaintedSection } from './PaintedSection'

type Action = 'walk' | 'bless' | 'flowers'
/** How long the curtain waits for the animation before showing the still picture. */
const STILL_AFTER = 4000
const duration: Record<Action, number> = { walk: 3020, bless: 3350, flowers: 4150 }

export function Hero() {
  const { hero, scenes, ui } = useContent()
  const { paused } = useMotion()
  const intro = useContext(IntroContext)
  const heroRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const replayRef = useRef<HTMLButtonElement>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const [shower, setShower] = useState(0)
  const [ready, setReady] = useState(false)
  const api = useRef<{ request: (a: Action) => void; replay: () => void; setMotion: (off: boolean) => void }>({
    request: () => {}, replay: () => {}, setMotion: () => {},
  })
  const pausedAtMount = useRef(paused)
  const scenesRef = useRef(scenes)
  scenesRef.current = scenes

  /* Portrait controller: one clock drives breathing and gestures; frames stop off screen or in a background tab. */
  useEffect(() => {
    const stage = stageRef.current!, canvas = canvasRef.current!, hero = heroRef.current!
    const replay = replayRef.current!, status = statusRef.current!
    const controls = [...barRef.current!.querySelectorAll<HTMLButtonElement>('.scene-controls button')]
    let isPaused = pausedAtMount.current
    let draw: ((action: string, t: number, time?: number) => void) | undefined
    let current: { action: Action; time: number } | null | undefined
    let queued: Action | null | undefined
    let last: Action | undefined
    let gestures: Gestures | undefined
    let raf = 0, inView = true, elapsed = 0, tickTime: number | undefined, opening = false

    const requestFrame = () => {
      if (!raf && draw && !opening && !isPaused && inView && !document.hidden) raf = requestAnimationFrame(animate)
    }
    function finish() {
      current = null
      queued = null
      setShower(0)
      stage.dataset.action = 'rest'
      controls.forEach((btn) => btn.setAttribute('aria-pressed', 'false'))
      gestures?.prepare()
    }
    function animate(now: number) {
      raf = 0
      if (!inView || isPaused || document.hidden || opening) { tickTime = undefined; return }
      // Bound a dropped frame to avoid jumping across a foot contact.
      const dt = tickTime == null ? 0 : Math.min(42, now - tickTime)
      tickTime = now
      elapsed += dt
      if (!current) draw!('rest', 1, elapsed / 1000)
      else {
        current.time += dt
        const { action, time } = current
        const t = Math.min(1, time / duration[action])
        draw!(action, t, elapsed / 1000)
        if (t === 1) {
          const next = queued
          finish()
          if (next) play(next)
        }
      }
      requestFrame()
    }
    function play(action: Action) {
      if (!draw) return
      if (current) {
        if (current.action !== action) queued = action
        return
      }
      if (action !== 'walk') {
        last = action
        replay.hidden = false
        status.textContent = scenesRef.current[action]
      }
      stage.dataset.action = action
      controls.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.action === action)))
      if (isPaused) { replay.hidden = true; draw(action, 0.5); return }
      if (action === 'flowers') setShower((n) => n + 1)
      current = { action, time: 0 }
      requestFrame()
    }
    function request(action: Action) {
      const box = stage.getBoundingClientRect()
      if (box.top + box.height * 0.19 < 0 || box.bottom > innerHeight) {
        stage.scrollIntoView({ block: 'center', behavior: isPaused ? 'instant' : 'smooth' })
      }
      if (isPaused && stage.dataset.action === action) { finish(); draw!('rest', 1) }
      else play(action)
    }
    function setMotion(off: boolean) {
      isPaused = off
      const drapes = intro.current
      if (off && drapes && !drapes.hidden) drapes.click()
      finish()
      tickTime = undefined
      draw?.('rest', 1)
      requestFrame()
      replay.hidden = off || !last
    }
    api.current = { request, replay: () => last && request(last), setMotion }

    const visibility = () => { tickTime = undefined; if (!document.hidden) requestFrame() }
    document.addEventListener('visibilitychange', visibility)

    const watcher = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView) requestFrame()
      else tickTime = undefined
    })
    watcher.observe(hero)

    const hideIntro = () => { if (intro.current) intro.current.hidden = true }
    // If the artwork is slow, open onto the still picture and swap in the animation later.
    let late = false
    const patience = setTimeout(() => { late = true; hideIntro() }, STILL_AFTER)
    function start(atlas: HTMLImageElement) {
      clearTimeout(patience)
      gestures = createGestures(canvas)
      draw = createPortrait(canvas, atlas, gestures)
      const enter = !late && !isPaused && !document.hidden && hero.getBoundingClientRect().bottom > 0
      draw!('walk', enter ? 0 : 1)
      stage.classList.add('ready')
      setReady(true)
      if (!enter) { hideIntro(); gestures.prepare(); requestFrame(); return }
      opening = true
      const reveal = () => {
        if (!opening) return
        opening = false
        if (!isPaused && !document.hidden && scrollY < innerHeight * 0.7) play('walk')
        else { draw!('rest', 1); gestures?.prepare(); requestFrame() }
      }
      try { openDrapes(intro.current, reveal) }
      catch { hideIntro(); reveal() }
    }
    const stopLoading = loadArtwork(couplePoses, start)

    return () => {
      cancelAnimationFrame(raf)
      gestures?.dispose()
      document.removeEventListener('visibilitychange', visibility)
      watcher.disconnect()
      clearTimeout(patience)
      stopLoading()
      api.current = { request: () => {}, replay: () => {}, setMotion: () => {} }
    }
  }, [intro])

  // Follow the motion toggle (skipped on first run, which the mount effect already covers).
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    api.current.setMotion(paused)
  }, [paused])

  return (
    <>
      <PaintedSection className="hero" aria-labelledby="couple" ref={heroRef}>
        <div className="hero-art" aria-hidden="true" />
        <div className="hero-soften" aria-hidden="true" />
        <div className="petal-field" aria-hidden="true"><Petals count={16} cycle /></div>
        <div className="hero-copy">
          <p className="eyebrow engraved">{hero.eyebrow}</p>
          <h1 id="couple">{hero.names[0]} <span>&amp;</span> {hero.names[1]}</h1>
          <p className="date">{hero.dateLine[0]} <span aria-hidden="true"></span> {hero.dateLine[1]}</p>
        </div>
        <div className="portrait-stage" data-action="rest" ref={stageRef}>
          <div className="portrait-glow" aria-hidden="true" />
          <img className="standing-portrait" src={coupleStill} fetchPriority="high" alt={hero.portraitAlt} width={918} height={918} />
          <canvas id="couple-canvas" ref={canvasRef} width={918} height={918} aria-hidden="true" />
          <div className="action-petals" aria-hidden="true">{shower > 0 && <Petals key={shower} count={48} />}</div>
        </div>
      </PaintedSection>
      <div id="interactions" className="interaction-bar" ref={barRef}>
        <div className="scene-controls">
          <button type="button" data-action="bless" aria-pressed="false" disabled={!ready} onClick={() => api.current.request('bless')}>
            <svg className="icon" aria-hidden="true"><use href="#shine" /></svg>{hero.blessLabel}
          </button>
          <span className="divider" aria-hidden="true" />
          <button type="button" data-action="flowers" aria-pressed="false" disabled={!ready} onClick={() => api.current.request('flowers')}>
            <svg className="icon" aria-hidden="true"><use href="#rose" /></svg>{hero.flowersLabel}
          </button>
        </div>
        <button className="replay" type="button" ref={replayRef} aria-label={ui.replayGesture} title={ui.replayGesture} hidden onClick={() => api.current.replay()}>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6" /></svg>
        </button>
        <p className="sr" data-scene-status role="status" ref={statusRef} />
      </div>
    </>
  )
}
