import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestUrl } from '@tanstack/react-start/server'
import arabicFont from '@fontsource-variable/alexandria/files/alexandria-arabic-wght-normal.woff2?url'
import { t } from '@/shared/i18n/t'
import type { MessageKey } from '@/shared/i18n/t'

const origin = createIsomorphicFn()
  .server((): string => {
    try {
      return getRequestUrl({ xForwardedProto: true }).origin
    } catch {
      // Outside a request (tests): a path.
      return ''
    }
  })
  .client((): string => window.location.origin)

/** Social image: 1200×630, exported from docs/brand, served from public/. A full URL: link crawlers want one. */
export const ogImage = () => `${origin()}/og/tis3a-og.png`

/**
 * The Arabic subset of Alexandria, asked for with the page: without it the swap re-wraps the text after first paint
 * (layout shift). `crossOrigin` is required for fonts, even on our own origin.
 */
export const arabicFontPreload = () => ({
  rel: 'preload',
  href: arabicFont,
  as: 'font',
  type: 'font/woff2',
  crossOrigin: 'anonymous' as const,
})

/** A route's own title: the page, then the brand. */
export const pageHead = (title: MessageKey) => () => ({
  meta: [{ title: `${t(title)} · ${t('brand.name')}` }],
})
