// Public API of the areas feature. Keep api/service.ts and api/mappers.ts internal.
export * from './components'
export { areasKeys } from './api/keys'
export { areasListOptions, useAreas } from './api/queries'
export type { Area, SubCategory } from './types'
