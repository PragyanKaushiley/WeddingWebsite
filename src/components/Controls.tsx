import { AnimatePresence, motion } from 'motion/react'
import { Languages, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useApp } from '@/providers/AppProviders'

export function ThemeButton() {
  const { theme, toggleTheme, t } = useApp()
  const label = theme === 'dark' ? t.controls.toLight : t.controls.toDark
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={label} className="relative size-9 shrink-0 overflow-hidden rounded-full">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex"
            >
              {theme === 'dark' ? <Moon className="size-5" /> : <Sun className="size-5" />}
            </motion.span>
          </AnimatePresence>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function LangButton() {
  const { toggleLang, t } = useApp()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="sm" onClick={toggleLang} aria-label={t.controls.toLang} className="h-9 w-[4.5rem] shrink-0 justify-center gap-1.5 rounded-full px-0 font-semibold leading-none">
          <Languages className="size-4" aria-hidden />
          {t.controls.langShort}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{t.controls.toLang}</TooltipContent>
    </Tooltip>
  )
}
