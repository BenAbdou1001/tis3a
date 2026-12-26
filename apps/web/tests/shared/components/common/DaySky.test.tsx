import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DaySky } from '@/shared/components/common/DaySky'

const draw = (ahead: boolean) => {
  const { container } = render(
    <DaySky
      day={{
        prayers: [
          { name: 'fajr', minute: 300 },
          { name: 'dhuhr', minute: 780 },
          { name: 'isha', minute: 1300 },
        ],
        sessions: [{ areaId: 'work', start: 900, minutes: 60 }],
      }}
      areas={[{ id: 'work', swatch: 'violet' }]}
      minute={600}
      sign={-1}
      labels={false}
      ahead={ahead}
    />,
  )
  return container
}

describe('DaySky', () => {
  it('keeps work for the time it is done', () => {
    expect(draw(false).querySelector('[data-sky-session]')).toBeNull()
  })

  it('shows the whole plan of a day ahead', () => {
    expect(draw(true).querySelector('[data-sky-session="900"]')).not.toBeNull()
  })
})
