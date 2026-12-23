/** Loads the couple's artwork sheet and hands it over only once it can really be drawn. */
import rig from '@/engine/couple-rig.json'

/** Places on the sheet that are always painted: the middle of each body and head. */
const painted = [rig.parts.b_body, rig.parts.b_head, rig.parts.g_jacket, rig.parts.g_head].map(({ r: [x, y, w, h] }): [number, number] => [x + (w >> 1), y + (h >> 1)])

/** A phone can report a picture as loaded and still draw nothing from it, so try it. */
function drawable(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return false
  return painted.every(([x, y]) => {
    ctx.clearRect(0, 0, 1, 1)
    ctx.drawImage(image, x, y, 1, 1, 0, 0, 1, 1)
    return ctx.getImageData(0, 0, 1, 1).data[3] > 0
  })
}

/** Keeps trying until the sheet is unpacked. Returns a function that stops it. */
export function loadArtwork(url: string, ready: (image: HTMLImageElement) => void): () => void {
  let timer: ReturnType<typeof setTimeout>
  let pause = 500
  let stopped = false
  function attempt() {
    const image = new Image()
    image.fetchPriority = 'high'
    image.src = url
    // decode() can refuse a large picture that did load, so the test draw has the last word.
    const check = () => {
      if (stopped) return
      if (image.complete && image.naturalWidth && drawable(image)) return ready(image)
      timer = setTimeout(attempt, pause)
      pause = Math.min(pause * 2, 8000)
    }
    image.decode().then(check, check)
  }
  attempt()
  return () => { stopped = true; clearTimeout(timer) }
}
