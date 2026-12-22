import type { ConfigService } from '@nestjs/config';
import type { DatabaseService } from '@common/database/services/database.service';
import { UsersAvatarDomain } from '@modules/users/domains/users.avatar.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersAvatarInvalidException } from '@modules/users/exceptions/users.avatar-invalid.exception';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import type { UsersRepository } from '@modules/users/repositories/users.repository';

describe('UsersAvatarDomain', () => {
    const usersRepository = {
        saveAvatar: vi.fn(),
        deleteAvatar: vi.fn(),
        findAvatar: vi.fn(),
        updateProfile: vi.fn(),
    };
    const me = { user: { id: 'u' }, settings: {} };
    const usersDomain = { getOneById: vi.fn() };
    const databaseService = {
        withTransaction: vi.fn(
            async (callback: (tx: unknown) => Promise<unknown>) =>
                callback('tx'),
        ),
    };
    const domain = new UsersAvatarDomain(
        usersRepository as unknown as UsersRepository,
        usersDomain as unknown as UsersDomain,
        databaseService as unknown as DatabaseService,
        {
            getOrThrow: () => ({ apiOrigin: 'https://api.example.com' }),
        } as unknown as ConfigService,
    );
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

    beforeEach(() => {
        vi.clearAllMocks();
        usersDomain.getOneById.mockResolvedValue(me);
    });

    it('stores a JPEG and points the profile at its link in one transaction', async () => {
        usersRepository.saveAvatar.mockResolvedValue('key');

        expect(await domain.save('u', jpeg.toString('base64'))).toBe(me);

        expect(usersRepository.saveAvatar).toHaveBeenCalledWith(
            'u',
            jpeg,
            'tx',
        );
        expect(usersRepository.updateProfile).toHaveBeenCalledWith(
            'u',
            { avatarUrl: 'https://api.example.com/v1/avatars/key.jpg' },
            'tx',
        );
        expect(databaseService.withTransaction).toHaveBeenCalledOnce();
    });

    it.each(['<svg onload="alert(1)"/>', '\x89PNG', ''])(
        'refuses bytes that are not a JPEG with avatarInvalid: %j',
        async content => {
            await expect(
                domain.save('u', Buffer.from(content).toString('base64')),
            ).rejects.toBeInstanceOf(UsersAvatarInvalidException);
            expect(usersRepository.saveAvatar).not.toHaveBeenCalled();
        },
    );

    it('removes the picture and its link together', async () => {
        await domain.remove('u');

        expect(usersRepository.deleteAvatar).toHaveBeenCalledWith('u', 'tx');
        expect(usersRepository.updateProfile).toHaveBeenCalledWith(
            'u',
            { avatarUrl: null },
            'tx',
        );
    });

    it('reads a picture by its key, notFound once it is gone', async () => {
        usersRepository.findAvatar.mockResolvedValueOnce(jpeg);

        expect(await domain.image('key')).toBe(jpeg);
        usersRepository.findAvatar.mockResolvedValueOnce(null);
        await expect(domain.image('key')).rejects.toBeInstanceOf(
            UsersNotFoundException,
        );
    });
});
