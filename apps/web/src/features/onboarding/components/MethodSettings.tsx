import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import type { CalcMethod } from '@tis3a/contracts'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { t } from '@/shared/i18n/t'
import { methodOptions } from '../lib/methods'

interface MethodSettingsProps {
  value: CalcMethod
  onChange: (method: CalcMethod) => void
}

/** "إعدادات الحساب": a native disclosure holding the calculation method. */
export function MethodSettings({ value, onChange }: MethodSettingsProps) {
  const id = useId()
  return (
    <details className="group rounded-2xl border bg-card px-4 text-card-foreground">
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-md text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        {t('onboarding.account.title')}
        <ChevronDown
          aria-hidden="true"
          className="ms-auto size-4 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-2 pb-4">
        <Label htmlFor={id}>{t('onboarding.account.method')}</Label>
        <Select
          value={value}
          onValueChange={(method) => onChange(method as CalcMethod)}
        >
          <SelectTrigger id={id} className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {methodOptions().map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </details>
  )
}
