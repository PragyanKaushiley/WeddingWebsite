import { ArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Jasmine } from '@/components/Jasmine'
import { useApp } from '@/providers/AppProviders'

export function Footer() {
  const { t } = useApp()
  return (
    <footer className="bg-deep px-4 pb-28 pt-12 sm:px-6 md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
        <div className="flex items-center gap-4">
          <Jasmine className="size-10 text-gold" />
          <div>
            <p className="eyebrow text-gold">{t.footer.with}</p>
            <p className="font-serif text-3xl italic">{t.hero.one} {t.hero.and} {t.hero.two}</p>
          </div>
        </div>
        <Button variant="ghost" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="gap-2 rounded-full">{t.footer.top}<ArrowUp className="size-4" /></Button>
      </div>
    </footer>
  )
}
