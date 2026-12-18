import { nav, site } from '@/config/site'

export function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <a href="#home" className="font-serif text-xl">{site.partnerOne[0]} & {site.partnerTwo[0]}</a>
        <nav className="flex gap-5 text-sm">
          {nav.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="text-muted-foreground transition-colors hover:text-foreground">
              {n.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}
