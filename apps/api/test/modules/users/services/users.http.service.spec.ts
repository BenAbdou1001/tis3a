import type { UsersAvatarDomain } from '@modules/users/domains/users.avatar.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import type {
    IUsers,
    IUsersSettings,
} from '@modules/users/interfaces/users.interface';
import { UsersHttpService } from '@modules/users/services/users.http.service';
import { UsersUtil } from '@modules/users/utils/users.util';

const user = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    email: 'a@example.com',
    emailVerifiedAt: null,
    displayName: 'A',
    avatarUrl: null,
    googleSub: null,
    passwordHash: 'scrypt$secret',
    locale: 'ar',
    onboardedAt: new Date('2026-01-01T00:00:00Z'),
    createdAt: new Date(),
    updatedAt: new Date(),
} satisfies IUsers;
const settings = {
    userId: user.id,
    lat: null,
    lng: null,
    city: null,
    countryCode: null,
    timezone: null,
    calcMethod: 'isna',
    madhab: 'shafi',
    highLatRule: 'middle_of_the_night',
    prayerOffsets: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    daysOff: [],
    weekStartDow: 0,
    weekStartDowNext: null,
    weekStartNextFrom: null,
    weeklyTargetMinutes: 1140,
    theme: 'system',
    updatedAt: new Date(),
} satisfies IUsersSettings;

describe('UsersHttpService', () => {
    const usersDomain = {
        getOneById: vi.fn(),
        updateMe: vi.fn(),
        updateSettings: vi.fn(),
        completeOnboarding: vi.fn(),
    };
    const usersAvatarDomain = {
        save: vi.fn(),
        remove: vi.fn(),
        image: vi.fn(),
    };
    const service = new UsersHttpService(
        usersDomain as unknown as UsersDomain,
        new UsersUtil(),
        usersAvatarDomain as unknown as UsersAvatarDomain,
    );

    beforeEach(() => vi.resetAllMocks());

    it('saves, removes and serves the picture', async () => {
        const avatarUrl = 'https://api.example.com/v1/avatars/k.jpg';
        usersAvatarDomain.save.mockResolvedValue({
            user: { ...user, avatarUrl },
            settings,
        });
        usersAvatarDomain.remove.mockResolvedValue({ user, settings });
        usersAvatarDomain.image.mockResolvedValue(Buffer.from('jpeg'));

        const saved = await service.updateAvatar(user.id, { image: '/9j/' });
        const removed = await service.removeAvatar(user.id);

        expect(usersAvatarDomain.save).toHaveBeenCalledWith(user.id, '/9j/');
        expect(saved.data.avatarUrl).toBe(avatarUrl);
        expect(usersAvatarDomain.remove).toHaveBeenCalledWith(user.id);
        expect(removed.data.avatarUrl).toBeNull();
        expect(await service.avatar('k')).toEqual(Buffer.from('jpeg'));
    });

    it('reads the user of the given id and answers the wire shape', async () => {
        usersDomain.getOneById.mockResolvedValue({ user, settings });

        const answer = await service.getMe(user.id);

        expect(usersDomain.getOneById).toHaveBeenCalledWith(user.id);
        expect(answer.data).toMatchObject({
            id: user.id,
            onboarded: true,
            hasPassword: true,
            hasGoogle: false,
        });
        expect(JSON.stringify(answer)).not.toContain('scrypt');
    });

    it('lets a missing user through as users.notFound', async () => {
        usersDomain.getOneById.mockRejectedValue(new UsersNotFoundException());

        await expect(service.getMe(user.id)).rejects.toThrow(
            UsersNotFoundException,
        );
    });

    it('answers the wire shape after a profile change', async () => {
        usersDomain.updateMe.mockResolvedValue({
            user: { ...user, displayName: 'B' },
            settings: { ...settings, theme: 'dark' },
        });

        const answer = await service.updateMe(user.id, {
            displayName: 'B',
            theme: 'dark',
        });

        expect(usersDomain.updateMe).toHaveBeenCalledWith(user.id, {
            displayName: 'B',
            theme: 'dark',
        });
        expect(answer.data).toMatchObject({
            displayName: 'B',
            settings: { theme: 'dark' },
        });
    });

    it('answers the wire shape and the refetch hint after a settings change', async () => {
        usersDomain.updateSettings.mockResolvedValue({
            user,
            settings: { ...settings, calcMethod: 'mwl' },
            refetch: ['today', 'days'],
        });

        const answer = await service.updateSettings(user.id, {
            calcMethod: 'mwl',
        });

        expect(usersDomain.updateSettings).toHaveBeenCalledWith(user.id, {
            calcMethod: 'mwl',
        });
        expect(answer.data).toMatchObject({
            id: user.id,
            settings: { calcMethod: 'mwl' },
            refetch: ['today', 'days'],
        });
        expect(JSON.stringify(answer)).not.toContain('scrypt');
    });

    it('answers the wire shape once onboarding is complete', async () => {
        usersDomain.completeOnboarding.mockResolvedValue({ user, settings });

        const answer = await service.completeOnboarding(user.id);

        expect(usersDomain.completeOnboarding).toHaveBeenCalledWith(user.id);
        expect(answer.data.onboarded).toBe(true);
    });
});
