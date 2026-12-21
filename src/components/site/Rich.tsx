import { Fragment } from 'react'
import type { Rich as RichText } from '@/content/types'

/** Renders text with inline links. Links open in the same tab, as in the original design. */
export function Rich({ parts }: { parts: RichText }) {
  return (
    <>
      {parts.map((part, i) =>
        typeof part === 'string' ? <Fragment key={i}>{part}</Fragment> : <a key={i} href={part.href}>{part.text}</a>,
      )}
    </>
  )
}
