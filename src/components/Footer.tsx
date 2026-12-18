import { ArrowUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Jasmine } from '@/components/Jasmine'
import { useApp } from '@/providers/AppProviders'

export function Footer() {
  const { t } = useApp()
  return (
    <footer className="bg-deep px-4 pb-28 pt-12 sm:px-6 md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <Jasmine className="size-12 text-gold" />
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
