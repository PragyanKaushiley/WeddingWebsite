import { useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { MobileRsvpBar } from '@/components/MobileRsvpBar'
import { ScrollProgress } from '@/components/motion/ScrollProgress'
import { Marquee } from '@/components/motion/Marquee'
import { Hero } from '@/components/sections/Hero'
import { Countdown } from '@/components/sections/Countdown'
import { Invitation } from '@/components/sections/Invitation'
import { Itinerary } from '@/components/sections/Itinerary'
import { Know } from '@/components/sections/Know'
import { Venue } from '@/components/sections/Venue'
import { Faq } from '@/components/sections/Faq'
import { Rsvp } from '@/components/sections/Rsvp'
import { Splash, initialPhase, type SplashPhase } from '@/components/Splash'
import { useApp } from '@/providers/AppProviders'

export default function App() {
  const { t } = useApp()
  const [phase, setPhase] = useState<SplashPhase>(initialPhase)
  return (
    <>
      {phase !== 'done' && <Splash phase={phase} onOpen={() => setPhase('opening')} onDone={() => setPhase('done')} />}
      <div inert={phase === 'closed'}>
      <a href="#home" className="sr-only z-[110] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4">{t.nav.skip}</a>
      <ScrollProgress />
      <Navbar />
      <main>
        {/* Zoom only wraps the hero, and only while the doors are in play, so fixed UI keeps working afterwards. */}
        <div className={phase === 'closed' ? 'splash-pre' : phase === 'opening' ? 'splash-focus' : undefined}><Hero /></div>
        <Countdown />
        <Marquee items={t.marquee} />
        <Invitation />
        <Itinerary />
        <Know />
        <Venue />
        <Faq />
        <Rsvp />
      </main>
      <Footer />
      <MobileRsvpBar />
      </div>
      <Toaster position="top-center" />
    </>
  )
}
