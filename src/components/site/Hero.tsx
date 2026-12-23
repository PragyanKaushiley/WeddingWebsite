import { useContext, useEffect, useRef, useState } from 'react'
import { useContent } from '@/content'
import { createPortrait, durations as duration, heldAt } from '@/engine/portrait'
import { openDrapes } from '@/engine/drapes'
import coupleRig from '@/assets/couple-rig.webp'
import coupleStanding from '@/assets/couple-standing.webp'
import coupleBless from '@/assets/couple-bless.webp'
import coupleFlowers from '@/assets/couple-flowers.webp'
import { loadArtwork } from '@/lib/artwork'
import { IntroContext, Petals, useMotion } from './motion'
import { PaintedSection } from './PaintedSection'

type Action = 'walk' | 'bless' | 'flowers'
/** How long the curtain waits for the animation before showing the still picture. */
const STILL_AFTER = 4000

export function Hero() {
  const { hero, scenes, ui } = useContent()
  const { paused } = useMotion()
  const intro = useContext(IntroContext)
  const heroRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stillRef = useRef<HTMLImageElement>(null)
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
    const root = document.documentElement
    let isPaused = pausedAtMount.current
    /** `staticOnly` means there is no WebGL: it swaps still pictures instead of moving. */
    let draw: { (action: string, t: number, time?: number): void; staticOnly?: boolean } | undefined
    let current: { action: Action; time: number } | null | undefined
    let queued: Action | null | undefined
    let last: 'bless' | 'flowers' | undefined
    let raf = 0, inView = true, elapsed = 0, tickTime: number | undefined, opening = false

    const requestFrame = () => {
      if (!raf && draw && !draw.staticOnly && !opening && !isPaused && inView && !document.hidden) raf = requestAnimationFrame(animate)
    }
    function finish() {
      current = null
      queued = null
      setShower(0)
      root.classList.remove('held')
      status.textContent = ''
      stage.dataset.action = 'rest'
      controls.forEach((btn) => btn.setAttribute('aria-pressed', 'false'))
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
      const poseOnly = isPaused || draw.staticOnly
      if (poseOnly) finish()
      else if (current) {
        if (current.action !== action && action !== 'walk') {
          queued = action
          status.textContent = scenesRef.current.next[action]
        }
        return
      }
      if (action !== 'walk') {
        last = action
        replay.hidden = Boolean(poseOnly)
        status.textContent = scenesRef.current[action]
      }
      stage.dataset.action = action
      controls.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.action === action)))
      if (poseOnly) { draw(action, action === 'walk' ? 1 : heldAt[action], elapsed / 1000); return }
      if (action === 'flowers') setShower((n) => n + 1)
      current = { action, time: 0 }
      requestFrame()
    }
    function request(action: Action) {
      const box = stage.getBoundingClientRect()
      if (box.top + box.height * 0.19 < 0 || box.bottom > innerHeight) {
        stage.scrollIntoView({ block: 'center', behavior: isPaused ? 'instant' : 'smooth' })
      }
      if ((isPaused || draw?.staticOnly) && stage.dataset.action === action) { finish(); draw!('rest', 1, elapsed / 1000) }
      else play(action)
    }
    function setMotion(off: boolean) {
      isPaused = off
      const drapes = intro.current
      if (off && drapes && !drapes.hidden) drapes.click()
      // Pause holds the frame, also during the walk and the gestures, and resuming goes on from there.
      tickTime = undefined
      root.classList.toggle('held', off && Boolean(current))
      if (!off && !current && last && stage.dataset.action === last && !draw?.staticOnly) {
        current = { action: last, time: duration[last] * heldAt[last] }
      }
      if (off) { cancelAnimationFrame(raf); raf = 0 }
      requestFrame()
      replay.hidden = off || !last || Boolean(draw?.staticOnly)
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
      draw = createPortrait(canvas, atlas, stillRef.current)
      const enter = !late && !isPaused && !document.hidden && hero.getBoundingClientRect().bottom > 0
      draw!('walk', enter ? 0 : 1)
      stage.classList.add('ready')
      setReady(true)
      if (!enter) { hideIntro(); requestFrame(); return }
      opening = true
      const reveal = () => {
        if (!opening) return
        opening = false
        if (!isPaused && !document.hidden && scrollY < innerHeight * 0.7 && !draw!.staticOnly) play('walk')
        else { draw!('rest', 1); requestFrame() }
      }
      try { openDrapes(intro.current, reveal) }
      catch { hideIntro(); reveal() }
    }
    const stopLoading = loadArtwork(coupleRig, start)

    return () => {
      cancelAnimationFrame(raf)
      root.classList.remove('held')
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
          <img className="standing-portrait" ref={stillRef} src={coupleStanding} data-bless={coupleBless} data-flowers={coupleFlowers} fetchPriority="high" alt={hero.portraitAlt} width={1102} height={1102} />
          <canvas id="couple-canvas" ref={canvasRef} width={918} height={918} aria-hidden="true" />
          <div className="action-petals" aria-hidden="true">{shower > 0 && <Petals key={shower} count={24} shower />}</div>
        </div>
      </PaintedSection>
      <div id="interactions" className="interaction-bar" ref={barRef}>
        <div className="scene-controls" role="group" aria-label={hero.controlsLabel}>
          <button type="button" aria-controls="couple-canvas" data-action="bless" aria-pressed="false" disabled={!ready} onClick={() => api.current.request('bless')}>
            <svg className="icon" aria-hidden="true"><use href="#shine" /></svg>{hero.blessLabel}
          </button>
          <span className="divider" aria-hidden="true" />
          <button type="button" aria-controls="couple-canvas" data-action="flowers" aria-pressed="false" disabled={!ready} onClick={() => api.current.request('flowers')}>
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
