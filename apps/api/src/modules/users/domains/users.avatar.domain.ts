import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '@common/database/services/database.service';
import type { IShareConfig } from '@configs/share.config';
import { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersAvatarInvalidException } from '@modules/users/exceptions/users.avatar-invalid.exception';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import type { IUsersWithSettings } from '@modules/users/interfaces/users.interface';
import { UsersRepository } from '@modules/users/repositories/users.repository';

/** The first bytes of every JPEG. */
const JpegStart = Buffer.from([0xff, 0xd8, 0xff]);

@Injectable()
export class UsersAvatarDomain {
    private readonly apiOrigin: string;

    constructor(
        private readonly usersRepository: UsersRepository,
        private readonly usersDomain: UsersDomain,
        private readonly databaseService: DatabaseService,
        configService: ConfigService,
    ) {
        this.apiOrigin =
            configService.getOrThrow<IShareConfig>('share').apiOrigin;
    }

    /**
     * Stores the picture (base64) in place of the previous one, under a new link so no cache shows the old one.
     * shortcut: the link is stored with the API's origin; if that origin moves, rewrite `users.avatar_url`.
     */
    async save(userId: string, image: string): Promise<IUsersWithSettings> {
        const jpeg = Buffer.from(image, 'base64');
        if (!jpeg.subarray(0, JpegStart.length).equals(JpegStart)) {
            throw new UsersAvatarInvalidException();
        }
        await this.databaseService.withTransaction(async tx => {
            const key = await this.usersRepository.saveAvatar(userId, jpeg, tx);
            await this.usersRepository.updateProfile(
                userId,
                { avatarUrl: `${this.apiOrigin}/v1/avatars/${key}.jpg` },
                tx,
            );
        });

        return this.usersDomain.getOneById(userId);
    }

    /** Back to no picture, the one from Google included. */
    async remove(userId: string): Promise<IUsersWithSettings> {
        await this.databaseService.withTransaction(async tx => {
            await this.usersRepository.deleteAvatar(userId, tx);
            await this.usersRepository.updateProfile(
                userId,
                { avatarUrl: null },
                tx,
            );
        });

        return this.usersDomain.getOneById(userId);
    }

    /** The JPEG behind a link; a replaced or removed one is gone. */
    async image(key: string): Promise<Buffer> {
        const jpeg = await this.usersRepository.findAvatar(key);
        if (!jpeg) {
            throw new UsersNotFoundException();
        }

        return jpeg;
    }
}
