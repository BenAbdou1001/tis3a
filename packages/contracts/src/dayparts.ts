import type { Block } from './shared.js'

/** One part of a divided period: work on an area, or rest (`areaId: null`). */
export interface DayPartDto {
  areaId: string | null
  minutes: number
}

/**
 * How the user divided one block of one day. The parts follow each other from `start`; the time after the last one is
 * open. No parts: the user keeps the whole period open.
 */
export interface DayDivisionDto {
  /** Local `HH:MM`: the block's start, or the minute the user divided it when it was already running. */
  start: string
  parts: DayPartDto[]
}

/**
 * Body of PUT /v1/dayparts/update/:block, answered by the saved `DaypartsDto`: divides a block of today, only today
 * (the usual Focus/Rest choice stays in PUT /v1/blocks/settings). At most 12 parts of 1 to 1440 minutes; what passes the end
 * of the block is cut off. 404 `dayparts.notFound`: the block does not exist today, or an area is not an active one
 * of the user. 422 `dayparts.over`: the block is over. DELETE /v1/dayparts/delete/:block (204) brings the plan's
 * suggestion back.
 */
export interface DaypartsUpdateRequest {
  parts: DayPartDto[]
}

export interface DaypartsDto extends DayDivisionDto {
  block: Block
}
