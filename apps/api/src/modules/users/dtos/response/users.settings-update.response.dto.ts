import { z } from 'zod';
import { UsersMeResponseSchema } from '@modules/users/dtos/response/users.me.response.dto';

/**
 * Shapes the answer of PUT /v1/me/settings (contracts `MeSettingsUpdateResponse`): the user plus what clients reload.
 * @public
 */
export const UsersSettingsUpdateResponseSchema = UsersMeResponseSchema.extend({
    refetch: z.array(z.enum(['today', 'days'])),
});

/**
 * The user after a settings change.
 * @public
 */
export type UsersSettingsUpdateResponseDto = z.infer<
    typeof UsersSettingsUpdateResponseSchema
>;
