import arabicFont from '@fontsource-variable/alexandria/files/alexandria-arabic-wght-normal.woff2?url'
import { getLocale } from '@/shared/lib/locale'
import { t } from '@/shared/i18n/t'

// Social image: 1200×630, exported from docs/brand, served from public/.
const OG_IMAGE = '/og/tis3a-og.png'

export const landingHead = () => ({
  // The h1 is set in the Arabic subset of Alexandria (already loaded by the app, not a new font). Preloading it stops
  // the swap from re-wrapping the h1 after first paint, which shifted the mark below it (CLS 0.09 -> 0). `crossOrigin`
  // is required for fonts, even on our own origin.
  links: [
    {
      rel: 'preload',
      href: arabicFont,
      as: 'font',
      type: 'font/woff2',
      crossOrigin: 'anonymous' as const,
    },
  ],
  meta: [
    { title: t('landing.meta.title') },
    { name: 'description', content: t('landing.meta.description') },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: getLocale() },
    { property: 'og:title', content: t('landing.meta.title') },
    { property: 'og:description', content: t('landing.meta.description') },
    { property: 'og:image', content: OG_IMAGE },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: t('landing.meta.imageAlt') },
  ],
})
