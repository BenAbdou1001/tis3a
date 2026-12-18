import { createFileRoute } from '@tanstack/react-router'
import { TodaySessions } from '@/features/sessions'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { t } from '@/shared/i18n/t'

// shortcut: today's sessions stand in for the Today page until W2.5 builds it and mounts the dialogs from its agenda.
export const Route = createFileRoute('/_app/today')({
  component: () => (
    <>
      <PageHeader title={t('shell.pages.today')} />
      <TodaySessions />
    </>
  ),
})
