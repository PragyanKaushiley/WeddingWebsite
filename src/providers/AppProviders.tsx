import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { dictionaries, type Dict, type Lang } from '@/i18n/translations'

type Theme = 'light' | 'dark'

interface Ctx {
  lang: Lang
  t: Dict
  toggleLang: () => void
  theme: Theme
  toggleTheme: () => void
}

const AppContext = createContext<Ctx | null>(null)

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null
    if (v && allowed.includes(v)) return v
  } catch { /* storage may be unavailable */ }
  return fallback
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() =>
    readStored('theme', ['light', 'dark'], matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'),
  )
  const [lang, setLang] = useState<Lang>(() =>
    readStored('lang', ['en', 'hi'], (navigator.language || '').startsWith('hi') ? 'hi' : 'en'),
  )

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#10162d' : '#f7f1e6')
    try { localStorage.setItem('theme', theme) } catch { /* ignore */ }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem('lang', lang) } catch { /* ignore */ }
  }, [lang])

  const toggleTheme = useCallback(() => setTheme((v) => (v === 'dark' ? 'light' : 'dark')), [])
  const toggleLang = useCallback(() => setLang((v) => (v === 'en' ? 'hi' : 'en')), [])
  const value = useMemo<Ctx>(
    () => ({ lang, t: dictionaries[lang], toggleLang, theme, toggleTheme }),
    [lang, theme, toggleLang, toggleTheme],
  )

  return (
    <AppContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={150}>{children}</TooltipProvider>
      </MotionConfig>
    </AppContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProviders')
  return ctx
}
