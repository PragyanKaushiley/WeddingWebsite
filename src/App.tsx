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
import { useApp } from '@/providers/AppProviders'

export default function App() {
  const { t } = useApp()
  return (
    <>
      <ScrollProgress />
      <Navbar />
      <main>
        <Hero />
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
      <Toaster position="top-center" />
    </>
  )
}
