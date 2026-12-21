import { useRef } from 'react'
import { Drapes } from '@/components/site/Drapes'
import { IntroContext, MotionProvider } from '@/components/site/motion'
import { Page } from '@/components/site/Page'
import { Symbols } from '@/components/site/Symbols'

export default function App() {
  const intro = useRef<HTMLDivElement>(null)
  return (
    <MotionProvider>
      <IntroContext.Provider value={intro}>
        <Drapes />
        <Symbols />
        <Page />
      </IntroContext.Provider>
    </MotionProvider>
  )
}
