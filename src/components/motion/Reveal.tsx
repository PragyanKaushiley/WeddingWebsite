import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Dir = 'up' | 'down' | 'left' | 'right' | 'none'
const offset = (d: Dir, v: number) => ({ x: d === 'left' ? v : d === 'right' ? -v : 0, y: d === 'up' ? v : d === 'down' ? -v : 0 })

/** Fades and slides content in once it scrolls into view. */
export function Reveal({ children, delay = 0, from = 'up', distance = 28, className, blur = false }: {
  children: ReactNode; delay?: number; from?: Dir; distance?: number; className?: string; blur?: boolean
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, ...offset(from, distance), filter: blur ? 'blur(8px)' : 'blur(0px)' }}
      whileInView={{ opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

/** Word-by-word blur-in headline. Keeps the whole sentence available to screen readers. */
export function SplitWords({ text, className, delay = 0, as: Tag = 'span' }: {
  text: string; className?: string; delay?: number; as?: 'span' | 'h1' | 'h2' | 'h3'
}) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  if (reduce) return <Tag className={className}>{text}</Tag>
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block whitespace-pre"
          initial={{ opacity: 0, y: '0.55em', filter: 'blur(8px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          transition={{ duration: 0.7, delay: delay + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
        >
          {w + (i < words.length - 1 ? ' ' : '')}
        </motion.span>
      ))}
    </Tag>
  )
}

/** Image that unveils with a clip-path wipe plus a slow zoom. */
export function RevealImage({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={cn('overflow-hidden', className)}>{children}</div>
  return (
    <motion.div
      className={cn('overflow-hidden', className)}
      initial={{ clipPath: 'inset(14% 10% 14% 10% round 1.5rem)', scale: 0.94, opacity: 0.4 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 0rem)', scale: 1, opacity: 1 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}
