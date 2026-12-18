import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Height-animated reveal: content eases open instead of popping in and shoving the page. */
export function Collapse({ open, children, className }: { open: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0', className)} aria-hidden={!open} inert={!open}>
      <div className="min-h-0 overflow-hidden"><div className="px-px">{children}</div></div>
    </div>
  )
}
