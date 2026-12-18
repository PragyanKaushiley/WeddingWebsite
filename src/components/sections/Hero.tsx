import { motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { site } from '@/config/site'
import { Countdown } from '@/components/Countdown'

export function Hero() {
  return (
    <section id="home" className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}
        className="mb-6 text-xs uppercase tracking-[0.35em] text-primary">We're getting married</motion.p>
      <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.2 }}
        className="text-6xl md:text-8xl">
        {site.partnerOne}<span className="mx-4 text-primary">&</span>{site.partnerTwo}
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.6 }}
        className="mt-6 font-serif text-2xl text-muted-foreground">{site.dateLabel} · {site.location}</motion.p>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.9 }} className="mt-10">
        <Countdown target={site.date} />
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 1.2 }} className="mt-10">
        <Button asChild size="lg"><a href="#respond">RSVP</a></Button>
      </motion.div>
    </section>
  )
}
