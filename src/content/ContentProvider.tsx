import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { defaultPage, loadPage, type PageData } from './source'

const PageContext = createContext<PageData>(defaultPage)

export function ContentProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<PageData>(defaultPage)
  useEffect(() => {
    let live = true
    loadPage().then((next) => { if (live && next !== defaultPage) setPage(next) }).catch(() => { /* keep the bundled defaults */ })
    return () => { live = false }
  }, [])
  return <PageContext.Provider value={page}>{children}</PageContext.Provider>
}

export const useContent = () => useContext(PageContext).content
export const useLayout = () => useContext(PageContext).layout
