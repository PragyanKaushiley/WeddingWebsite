import { defaultContent, defaultLayout } from './site'
import type { PageLayout, SiteContent } from './types'

export interface PageData {
  content: SiteContent
  layout: PageLayout
}

/** What the page renders on first paint. Always available, so the site works with no network. */
export const defaultPage: PageData = { content: defaultContent, layout: defaultLayout }

/**
 * The single place that decides where page data comes from.
 * Today it returns the bundled defaults. To add a CMS, fetch `{ content, layout }` here
 * (for example from an API or database) and return it; the page swaps it in once loaded and
 * falls back to the defaults if the request fails. Nothing else in the app needs to change.
 */
export async function loadPage(): Promise<PageData> {
  return defaultPage
}
