import type { TaskDto } from '@tis3a/contracts'
import { WORK_ID } from './areas'

export const taskFixture = (overrides: Partial<TaskDto> = {}): TaskDto => ({
  id: 'be607f80-9203-4eb4-9fc5-e708192a3b4c',
  title: 'كتابة صفحة الهبوط',
  notes: 'النسخة العربية أولًا',
  areaId: WORK_ID,
  subCategoryId: '8b3e4c5d-6f70-4b81-8c92-b4d5e6f70819',
  thisWeek: true,
  isGoal: false,
  doneAt: null,
  state: 'pending',
  ...overrides,
})
