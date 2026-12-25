import { BLOCKS } from '@tis3a/contracts'
import type { Block, Prayer } from '@tis3a/contracts'

/** The prayer a block starts after, and `null` for a block that leads to one. */
export const prayerBefore = (block: Block): Prayer | null =>
  block.startsWith('after_') ? (block.slice('after_'.length) as Prayer) : null

/** The columns of a calendar: the blocks at least one of `days` has, in day order. */
export const columnsOf = (days: readonly (readonly Block[])[]): Block[] =>
  BLOCKS.filter((block) => days.some((blocks) => blocks.includes(block)))
