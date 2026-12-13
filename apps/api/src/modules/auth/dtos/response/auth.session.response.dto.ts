import { z } from 'zod';
import { UsersMeResponseSchema } from '@modules/users/dtos/response/users.me.response.dto';

/**
 * Shapes the answer of register, login and refresh (contracts `AuthSessionResponse`).
 * @public
 */
export const AuthSessionResponseSchema = z.object({
    user: UsersMeResponseSchema,
    tokens: z
        .object({ accessToken: z.string(), refreshToken: z.string() })
        .nullable(),
});

/**
 * The signed-in user and, for mobile, the tokens.
 * @public
 */
export type AuthSessionResponseDto = z.infer<typeof AuthSessionResponseSchema>;
