import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { errorMessage } from '@/shared/i18n/t'

/** The catalogue message of a failed save, announced to a screen reader. */
export function SaveError({ error }: { error: unknown }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="text-current">
        {errorMessage(error)}
      </AlertDescription>
    </Alert>
  )
}
