import { useQuery } from '@tanstack/react-query'
import { logAreasOptions, useWeekSessions } from '../api/queries'
import { SessionDialog } from './SessionDialog'

/**
 * The session dialog for one of today's sessions, by id: Today's agenda opens it. The row is read from the week's
 * sessions, so a refetch never leaves a stale copy open; once the session is gone (deleted) the dialog closes.
 */
export function TodaySessionDialog({
  id,
  onClose,
}: {
  id: string
  onClose: () => void
}) {
  const { sessions } = useWeekSessions()
  const areas = useQuery(logAreasOptions())
  const session = sessions.data?.find((s) => s.id === id)
  if (!session) {
    return null
  }
  return (
    <SessionDialog
      session={session}
      swatch={areas.data?.find((area) => area.id === session.areaId)?.swatch}
      onClose={onClose}
    />
  )
}
