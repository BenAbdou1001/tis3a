import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { BrandLockup } from '@/shared/components/common/BrandMark'
import { LanguageToggle } from '@/shared/components/common/LanguageToggle'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { t } from '@/shared/i18n/t'
import type { MessageKey } from '@/shared/i18n/t'

// The support address on the Google OAuth consent screen; privacy questions go there too.
const CONTACT_EMAIL = 'abdallahbenassloune@gmail.com'

function Section({
  title,
  children,
}: {
  title: MessageKey
  children: ReactNode
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">{t(title)}</h2>
      {children}
    </section>
  )
}

function Items({ keys }: { keys: readonly MessageKey[] }) {
  return (
    <ul className="list-disc space-y-2 ps-5">
      {keys.map((key) => (
        <li key={key}>{t(key)}</li>
      ))}
    </ul>
  )
}

export function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex h-[72px] w-full max-w-[760px] items-center justify-between px-5">
        <Link to="/" aria-label={t('legal.back')}>
          <BrandLockup />
        </Link>
        <div className="flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[760px] space-y-8 px-5 pb-16 pt-6 leading-relaxed">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">{t('legal.privacy.title')}</h1>
          <p className="text-muted-foreground text-sm">
            {t('legal.privacy.updated')}
          </p>
        </div>
        <p>{t('legal.privacy.intro')}</p>
        <Section title="legal.privacy.collect.title">
          <Items
            keys={[
              'legal.privacy.collect.account',
              'legal.privacy.collect.location',
              'legal.privacy.collect.content',
              'legal.privacy.collect.push',
            ]}
          />
        </Section>
        <Section title="legal.privacy.use.title">
          <p>{t('legal.privacy.use.body')}</p>
        </Section>
        <Section title="legal.privacy.google.title">
          <p>{t('legal.privacy.google.body')}</p>
        </Section>
        <Section title="legal.privacy.services.title">
          <Items
            keys={[
              'legal.privacy.services.hosting',
              'legal.privacy.services.geocoding',
              'legal.privacy.services.analytics',
              'legal.privacy.services.errors',
            ]}
          />
        </Section>
        <Section title="legal.privacy.cookies.title">
          <p>{t('legal.privacy.cookies.body')}</p>
        </Section>
        <Section title="legal.privacy.control.title">
          <p>{t('legal.privacy.control.body')}</p>
        </Section>
        <Section title="legal.privacy.security.title">
          <p>{t('legal.privacy.security.body')}</p>
        </Section>
        <Section title="legal.privacy.changes.title">
          <p>{t('legal.privacy.changes.body')}</p>
        </Section>
        <Section title="legal.privacy.contact.title">
          <p>
            {t('legal.privacy.contact.body')}{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              dir="ltr"
              className="text-primary underline underline-offset-4"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </Section>
      </main>
    </div>
  )
}
