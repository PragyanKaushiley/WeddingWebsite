import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Jasmine } from '@/components/Jasmine'
import { useApp } from '@/providers/AppProviders'

/** Thumb-reach RSVP shortcut on phones. Hidden near the top and when the form is on screen. */
export function MobileRsvpBar() {
  const { t } = useApp()
  const [past, setPast] = useState(false)
  const [inForm, setInForm] = useState(false)
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.9)
    on()
    window.addEventListener('scroll', on, { passive: true })
    const el = document.getElementById('rsvp')
    const io = el ? new IntersectionObserver(([e]) => setInForm(e.isIntersecting), { threshold: 0.15 }) : null
    if (el) io?.observe(el)
    return () => { window.removeEventListener('scroll', on); io?.disconnect() }
  }, [])
  const show = past && !inForm
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="safe-bottom fixed inset-x-0 bottom-0 z-40 px-4 pt-3 md:hidden"
        >
          <Button asChild size="lg" className="h-13 w-full rounded-full shadow-2xl shadow-black/30">
            <a href="#rsvp"><Jasmine className="mr-1 size-5" />{t.rsvp.sticky}</a>
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
