import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { UsersAvatarDomain } from '@modules/users/domains/users.avatar.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';
import type { UsersAvatarUpdateRequestDto } from '@modules/users/dtos/request/users.avatar-update.request.dto';
import type { UsersMeUpdateRequestDto } from '@modules/users/dtos/request/users.me-update.request.dto';
import type { UsersSettingsUpdateRequestDto } from '@modules/users/dtos/request/users.settings-update.request.dto';
import type { UsersMeResponseDto } from '@modules/users/dtos/response/users.me.response.dto';
import type { UsersSettingsUpdateResponseDto } from '@modules/users/dtos/response/users.settings-update.response.dto';
import { UsersUtil } from '@modules/users/utils/users.util';

@Injectable()
export class UsersHttpService {
    constructor(
        private readonly usersDomain: UsersDomain,
        private readonly usersUtil: UsersUtil,
        private readonly usersAvatarDomain: UsersAvatarDomain,
    ) {}

    /** Only ever the signed-in user: the id comes from the access token, never from the request. */
    async getMe(userId: string): Promise<IResponseReturn<UsersMeResponseDto>> {
        const { user, settings } = await this.usersDomain.getOneById(userId);

        return { data: this.usersUtil.mapMe(user, settings) };
    }

    async updateMe(
        userId: string,
        body: UsersMeUpdateRequestDto,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        const { user, settings } = await this.usersDomain.updateMe(
            userId,
            body,
        );

        return { data: this.usersUtil.mapMe(user, settings) };
    }

    async updateAvatar(
        userId: string,
        { image }: UsersAvatarUpdateRequestDto,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        const { user, settings } = await this.usersAvatarDomain.save(
            userId,
            image,
        );

        return { data: this.usersUtil.mapMe(user, settings) };
    }

    async removeAvatar(
        userId: string,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        const { user, settings } = await this.usersAvatarDomain.remove(userId);

        return { data: this.usersUtil.mapMe(user, settings) };
    }

    async avatar(key: string): Promise<Buffer> {
        return this.usersAvatarDomain.image(key);
    }

    async updateSettings(
        userId: string,
        body: UsersSettingsUpdateRequestDto,
    ): Promise<IResponseReturn<UsersSettingsUpdateResponseDto>> {
        const updated = await this.usersDomain.updateSettings(userId, body);

        return { data: this.usersUtil.mapSettingsUpdate(updated) };
    }

    async completeOnboarding(
        userId: string,
    ): Promise<IResponseReturn<UsersMeResponseDto>> {
        const { user, settings } =
            await this.usersDomain.completeOnboarding(userId);

        return { data: this.usersUtil.mapMe(user, settings) };
    }
}
