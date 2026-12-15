import { useId } from 'react'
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

/** The calculation method as one labelled select. */
export function MethodSettings({ value, onChange }: MethodSettingsProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{t('onboarding.account.method')}</Label>
      {/* Radix reads `ltr` without a DirectionProvider; the app is RTL. */}
      <Select
        dir="rtl"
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
  )
}
