import { useId } from 'react'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { t } from '@/shared/i18n/t'
import type { TaskArea } from '../types'

// Radix forbids an empty item value; this one stands for "no sub-category".
const NONE = 'none'

interface SubCategorySelectProps {
  value: string | null
  area: TaskArea
  onChange: (subCategoryId: string | null) => void
}

/** Only the chosen area's sub-categories, plus "none". */
export function SubCategorySelect({
  value,
  area,
  onChange,
}: SubCategorySelectProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{t('tasks.editor.subCategory')}</Label>
      <Select
        dir="rtl"
        value={value ?? NONE}
        onValueChange={(next) => onChange(next === NONE ? null : next)}
      >
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>
            {t('tasks.editor.noSubCategory')}
          </SelectItem>
          {area.subCategories.map((sub) => (
            <SelectItem key={sub.id} value={sub.id}>
              {sub.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
