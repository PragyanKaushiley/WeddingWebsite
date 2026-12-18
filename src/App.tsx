import { Toaster } from '@/components/ui/sonner'
import { Navbar } from '@/components/Navbar'
import { Hero } from '@/components/sections/Hero'
import { Story } from '@/components/sections/Story'
import { Details } from '@/components/sections/Details'
import { Respond } from '@/components/sections/Respond'
import { site } from '@/config/site'

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Story />
        <Details />
        <Respond />
      </main>
      <footer className="border-t py-10 text-center text-sm text-muted-foreground">
        {site.partnerOne} & {site.partnerTwo} · {site.dateLabel}
      </footer>
      <Toaster />
    </>
  )
}
