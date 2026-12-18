import type { AreaDto } from '@tis3a/contracts'

export const WORK_ID = '6f1c2a3b-4d5e-4f60-8a71-92b3c4d5e6f7'
export const STUDY_ID = '7a2d3b4c-5e6f-4a70-9b81-a3c4d5e6f708'

export const areaFixture = (overrides: Partial<AreaDto> = {}): AreaDto => ({
  id: WORK_ID,
  name: 'العمل',
  swatch: 'violet',
  position: 0,
  subCategories: [
    { id: '8b3e4c5d-6f70-4b81-8c92-b4d5e6f70819', name: 'التسويق' },
    { id: '9c4f5d6e-7081-4c92-9da3-c5e6f708192a', name: 'المنتج' },
  ],
  ...overrides,
})

export const areasFixture = (): AreaDto[] => [
  areaFixture(),
  areaFixture({
    id: STUDY_ID,
    name: 'الدراسة',
    swatch: 'slate',
    position: 1,
    subCategories: [
      { id: 'ad5f6e7f-8192-4da3-8eb4-d6f708192a3b', name: 'الرياضيات' },
    ],
  }),
]
