import { z } from 'zod';

/**
 * Validates the route params of GET /v1/avatars/:key.jpg.
 * @public
 */
export const UsersAvatarKeyRequestSchema = z.object({ key: z.uuid() }).strict();

/**
 * Route params of GET /v1/avatars/:key.jpg.
 * @public
 */
export type UsersAvatarKeyRequestDto = z.infer<
    typeof UsersAvatarKeyRequestSchema
>;
