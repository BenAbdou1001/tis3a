import type { Block, Prayer } from '@tis3a/contracts'

/** The columns of a week's calendar: a prayer and the blocks up to the next one. */
export const PERIODS: readonly { prayer: Prayer; blocks: readonly Block[] }[] =
  [
    {
      prayer: 'fajr',
      blocks: ['before_fajr', 'after_fajr', 'before_dhuhr'],
    },
    { prayer: 'dhuhr', blocks: ['after_dhuhr', 'before_asr'] },
    { prayer: 'asr', blocks: ['after_asr', 'before_maghrib'] },
    { prayer: 'maghrib', blocks: ['after_maghrib', 'before_isha'] },
    { prayer: 'isha', blocks: ['after_isha'] },
  ]
