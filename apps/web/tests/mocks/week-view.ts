import type { WeekDto } from '@tis3a/contracts'
import { toWeekView } from '@/features/week/api/mappers'
import { areasFixture } from './fixtures/areas'
import { weekDtoFixture } from './fixtures/weeks'

/** The fixture week as the page reads it. */
export const weekViewFixture = (overrides: Partial<WeekDto> = {}) =>
  toWeekView(weekDtoFixture(overrides), areasFixture())
