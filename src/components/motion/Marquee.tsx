import { Flower2 } from 'lucide-react'

/** Endless ticker of celebration names. Duplicated list + translateX(-50%) loop. */
export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items]
  return (
    <div className="relative overflow-hidden border-y bg-deep py-4" aria-hidden>
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap pr-10 motion-reduce:animate-none">
        {[0, 1].map((k) => (
          <div key={k} className="flex gap-10">
            {row.map((w, i) => (
              <span key={i} className="flex items-center gap-10 font-serif text-2xl text-foreground/90">
                {w}
                <Flower2 className="size-4 text-gold" />
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-deep to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-deep to-transparent" />
    </div>
  )
}
