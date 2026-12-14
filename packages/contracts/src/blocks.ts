import type { Block, BlockType } from './shared.js'

/** One block and whether the user keeps it for Focus or Rest. */
export interface BlockSettingDto {
  block: Block
  type: BlockType
}

/** Body of PUT /v1/blocks/settings: exactly the ten blocks, each once. Applies from today. */
export interface BlockSettingsUpdateRequest {
  blocks: BlockSettingDto[]
}
