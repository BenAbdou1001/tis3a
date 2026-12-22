import { AVATAR_MAX_BASE64_LENGTH } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of PUT /v1/me/avatar (contracts `MeAvatarUpdateRequest`); the domain checks the bytes are a JPEG.
 * @public
 */
export const UsersAvatarUpdateRequestSchema = z
    .object({ image: z.base64().min(1).max(AVATAR_MAX_BASE64_LENGTH) })
    .strict();

/**
 * Body of PUT /v1/me/avatar.
 * @public
 */
export type UsersAvatarUpdateRequestDto = z.infer<
    typeof UsersAvatarUpdateRequestSchema
>;
