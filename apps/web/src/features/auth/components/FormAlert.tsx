import { Alert, AlertDescription } from '@/shared/components/ui/alert'

interface FormAlertProps {
  message: string
  tone?: 'error' | 'info'
}

/** A banner above a form: announced when it appears (the Alert has role="alert"). */
export function FormAlert({ message, tone = 'error' }: FormAlertProps) {
  return (
    <Alert variant={tone === 'error' ? 'destructive' : 'default'}>
      <AlertDescription className="text-current">{message}</AlertDescription>
    </Alert>
  )
}
