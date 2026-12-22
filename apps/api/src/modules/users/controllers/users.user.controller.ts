import {
    Controller,
    Delete,
    Get,
    HttpCode,
    Patch,
    Post,
    Put,
} from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { UsersAvatarUpdateRequestSchema } from '@modules/users/dtos/request/users.avatar-update.request.dto';
import type { UsersAvatarUpdateRequestDto } from '@modules/users/dtos/request/users.avatar-update.request.dto';
import { UsersMeUpdateRequestSchema } from '@modules/users/dtos/request/users.me-update.request.dto';
import type { UsersMeUpdateRequestDto } from '@modules/users/dtos/request/users.me-update.request.dto';
import { UsersSettingsUpdateRequestSchema } from '@modules/users/dtos/request/users.settings-update.request.dto';
import type { UsersSettingsUpdateRequestDto } from '@modules/users/dtos/request/users.settings-update.request.dto';
import { UsersMeResponseSchema } from '@modules/users/dtos/response/users.me.response.dto';
import type { UsersMeResponseDto } from '@modules/users/dtos/response/users.me.response.dto';
import { UsersSettingsUpdateResponseSchema } from '@modules/users/dtos/response/users.settings-update.response.dto';
import type { UsersSettingsUpdateResponseDto } from '@modules/users/dtos/response/users.settings-update.response.dto';
import { UsersHttpService } from '@modules/users/services/users.http.service';

@Controller({ version: '1', path: '/me' })
export class UsersUserController {
    constructor(private readonly usersHttpService: UsersHttpService) {}

    @Get()
    @ApiSuccessResponse(
        'The signed-in user with settings and onboarding state',
        UsersMeResponseSchema,
        200,
    )
    async getMe(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        return this.usersHttpService.getMe(user.id);
    }

    @Patch()
    @ApiSuccessResponse(
        'Change the display name, locale or theme',
        UsersMeResponseSchema,
        200,
    )
    async updateMe(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: UsersMeUpdateRequestSchema })
        body: UsersMeUpdateRequestDto,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        return this.usersHttpService.updateMe(user.id, body);
    }

    @Put('/avatar')
    @ApiSuccessResponse(
        'Replace the profile picture with a JPEG; the answer carries its new link',
        UsersMeResponseSchema,
        200,
    )
    async updateAvatar(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: UsersAvatarUpdateRequestSchema })
        body: UsersAvatarUpdateRequestDto,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        return this.usersHttpService.updateAvatar(user.id, body);
    }

    @Delete('/avatar')
    @ApiSuccessResponse(
        'Remove the profile picture, the one from Google included',
        UsersMeResponseSchema,
        200,
    )
    async removeAvatar(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        return this.usersHttpService.removeAvatar(user.id);
    }

    @Put('/settings')
    @ApiSuccessResponse(
        'Change location, method, madhab, high-latitude rule, week start or weekly target',
        UsersSettingsUpdateResponseSchema,
        200,
    )
    async updateSettings(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: UsersSettingsUpdateRequestSchema })
        body: UsersSettingsUpdateRequestDto,
    ): Promise<IResponseReturn<UsersSettingsUpdateResponseDto>> {
        return this.usersHttpService.updateSettings(user.id, body);
    }

    @Post('/onboarding/complete')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Mark onboarding done once a location is set',
        UsersMeResponseSchema,
        200,
    )
    async completeOnboarding(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        return this.usersHttpService.completeOnboarding(user.id);
    }
}
