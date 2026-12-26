import type { CloseHabit } from '../types'

export const isOpenHabit = ({ status }: CloseHabit) =>
  status !== 'done' && status !== 'late'
