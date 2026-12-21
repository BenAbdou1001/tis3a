import { t } from '@/shared/i18n/t'

export const privacyHead = () => ({
  meta: [
    { title: t('legal.privacy.meta.title') },
    { name: 'description', content: t('legal.privacy.meta.description') },
  ],
})
