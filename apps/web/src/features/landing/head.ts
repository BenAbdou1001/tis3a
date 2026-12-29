import { ogImage } from '@/shared/lib/head'
import { getLocale } from '@/shared/lib/locale'
import { t } from '@/shared/i18n/t'

export const landingHead = () => ({
  meta: [
    { title: t('landing.meta.title') },
    { name: 'description', content: t('landing.meta.description') },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: getLocale() },
    { property: 'og:title', content: t('landing.meta.title') },
    { property: 'og:description', content: t('landing.meta.description') },
    { property: 'og:image', content: ogImage() },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { property: 'og:image:alt', content: t('landing.meta.imageAlt') },
  ],
})
