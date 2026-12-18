import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Jasmine } from '@/components/Jasmine'
import { LangButton, ThemeButton } from '@/components/Controls'
import { useApp } from '@/providers/AppProviders'
import { cn } from '@/lib/utils'

const links = ['home', 'invitation', 'itinerary', 'venue', 'rsvp'] as const

export function Navbar() {
  const { t } = useApp()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const label = (k: (typeof links)[number]) => (k === 'home' ? t.nav.home : t.nav[k])

  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 transition-all duration-500', scrolled ? 'border-b bg-background/80 backdrop-blur-lg' : 'bg-transparent')}>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <a href="#home" className="flex items-center gap-2 font-serif text-xl tracking-[0.12em]">
          <Jasmine className="size-6 text-gold" />
          <span>P <i className="text-gold">&amp;</i> U</span>
        </a>
        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex" aria-label="Main">
          {links.slice(1).map((k) => (
            <a key={k} href={`#${k}`} className="transition-colors hover:text-foreground">{label(k)}</a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <LangButton />
          <ThemeButton />
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full md:hidden" aria-label={t.nav.menu}><Menu className="size-5" /></Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[82vw] max-w-sm">
              <SheetHeader>
                <SheetTitle className="font-serif text-2xl">{t.hero.one} <i className="text-gold">{t.hero.and}</i> {t.hero.two}</SheetTitle>
                <SheetDescription>{t.hero.date}</SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4" aria-label="Menu">
                {links.map((k, i) => (
                  <SheetClose asChild key={k}>
                    <a
                      href={`#${k}`}
                      style={{ animationDelay: `${150 + i * 70}ms` }}
                      className="animate-in fade-in slide-in-from-right-6 fill-mode-both flex items-center justify-between border-b py-4 font-serif text-3xl duration-500"
                    >
                      {label(k)}
                      <span className="eyebrow text-gold">0{i + 1}</span>
                    </a>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
