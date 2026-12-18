import type { AreaDto } from '@tis3a/contracts'
import { describe, expect, it } from 'vitest'
import {
  firstUnusedSwatch,
  toArea,
  toFormValues,
  toUpdateRequest,
} from '@/features/areas/api/mappers'
import type { Area } from '@/features/areas'

const dto: AreaDto = {
  id: 'a1',
  name: 'العمل',
  swatch: 'teal',
  position: 0,
  subCategories: [{ id: 's1', name: 'التسويق' }],
}

const area = (swatch: Area['swatch'], id: string = swatch): Area => ({
  id,
  name: id,
  swatch,
  subCategories: [],
})

describe('areas mappers', () => {
  it('keeps the name, swatch and sub-categories in order', () => {
    expect(toArea(dto)).toEqual({
      id: 'a1',
      name: 'العمل',
      swatch: 'teal',
      subCategories: [{ id: 's1', name: 'التسويق' }],
    })
  })

  it('preselects the first swatch no area uses', () => {
    expect(firstUnusedSwatch([])).toBe('violet')
    expect(firstUnusedSwatch([area('violet'), area('ochre')])).toBe('slate')
  })

  it('falls back to the least used swatch, first on a tie, when all eight are used', () => {
    const all = (
      [
        'violet',
        'slate',
        'ochre',
        'rose',
        'forest',
        'teal',
        'brick',
        'khaki',
      ] as const
    ).map((swatch) => area(swatch))
    expect(firstUnusedSwatch(all)).toBe('violet')
    expect(firstUnusedSwatch([...all, area('violet', 'v2')])).toBe('slate')
  })

  it('starts a new area empty with the first unused swatch', () => {
    expect(toFormValues(undefined, [area('violet')])).toEqual({
      name: '',
      swatch: 'slate',
      subCategories: [],
    })
  })

  it('starts an edit from the area, each row keyed by its id', () => {
    expect(toFormValues(toArea(dto), []).subCategories).toEqual([
      { key: 's1', id: 's1', name: 'التسويق' },
    ])
  })

  it('sends the full trimmed list: saved rows with their id, new rows without', () => {
    expect(
      toUpdateRequest({
        name: ' العمل ',
        swatch: 'rose',
        subCategories: [
          { key: 'k', name: ' جديد ' },
          { key: 's1', id: 's1', name: 'التسويق' },
        ],
      }),
    ).toEqual({
      name: 'العمل',
      swatch: 'rose',
      subCategories: [{ name: 'جديد' }, { id: 's1', name: 'التسويق' }],
    })
  })
})
