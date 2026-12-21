import type { ComponentProps, ElementType } from 'react'

type Props<T extends ElementType> = { as?: T } & Omit<ComponentProps<T>, 'as'>

/** A section with the painted atmosphere layer the page's scroll effects draw into. */
export function PaintedSection<T extends ElementType = 'section'>({ as, className = '', children, ...rest }: Props<T>) {
  const Tag: ElementType = as ?? 'section'
  return (
    <Tag className={(className + ' painted-section').trim()} {...rest}>
      <div className="section-atmosphere" aria-hidden="true" />
      {children}
    </Tag>
  )
}
