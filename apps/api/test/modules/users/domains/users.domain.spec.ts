import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';
import { UsersGoogleEmailUnverifiedException } from '@modules/users/exceptions/users.google-email-unverified.exception';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import { UsersSettingsIncompleteException } from '@modules/users/exceptions/users.settings-incomplete.exception';
import type { IUsersWithSettings } from '@modules/users/interfaces/users.interface';
import type { UsersRepository } from '@modules/users/repositories/users.repository';

const now = new Date('2026-12-13T10:00:00Z');
const aggregate = (
    user: object = {},
    settings: object = {},
): IUsersWithSettings =>
    ({
        user: {
            id: 'u1',
            email: 'a@example.com',
            emailVerifiedAt: null,
            googleSub: null,
            ...user,
        },
        settings: {
            userId: 'u1',
            lat: null,
            lng: null,
            timezone: null,
            city: null,
            countryCode: null,
            ...settings,
        },
    }) as IUsersWithSettings;

describe('UsersDomain', () => {
    const repo = {
        findOneById: vi.fn(),
        findOneByEmail: vi.fn(),
        findOneByGoogleSub: vi.fn(),
        create: vi.fn(),
        linkGoogle: vi.fn(),
        setPassword: vi.fn(),
        markEmailVerified: vi.fn(),
    };
    const database = {
        withTransaction: vi.fn((cb: (tx: object) => unknown) => cb({})),
    };
    const domain = new UsersDomain(
        repo as unknown as UsersRepository,
        database as unknown as DatabaseService,
        { now: () => now } as ClockService,
    );
    const google = {
        sub: 'g1',
        email: 'a@example.com',
        emailVerified: true,
        displayName: 'A',
        avatarUrl: null,
    };

    beforeEach(() => {
        vi.resetAllMocks();
        database.withTransaction.mockImplementation(
            (cb: (tx: object) => unknown) => cb({}),
        );
    });

    it('getOneById throws when missing', async () => {
        repo.findOneById.mockResolvedValue(null);

        await expect(domain.getOneById('x')).rejects.toThrow(
            UsersNotFoundException,
        );
    });

    it('createWithPassword returns the created user', async () => {
        repo.create.mockResolvedValue(aggregate());

        await expect(
            domain.createWithPassword({
                email: 'A@Example.com',
                displayName: 'A',
                passwordHash: 'h',
            }),
        ).resolves.toMatchObject({ user: { id: 'u1' } });
    });

    it('createWithPassword raises emailTaken when the repository refuses the insert', async () => {
        repo.create.mockResolvedValue(null);

        await expect(
            domain.createWithPassword({
                email: 'a@example.com',
                displayName: 'A',
                passwordHash: 'h',
            }),
        ).rejects.toThrow(UsersEmailTakenException);
    });

    it('resolveGoogleUser returns the user already linked to the subject', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(
            aggregate({ googleSub: 'g1' }),
        );

        await domain.resolveGoogleUser(google);

        expect(repo.create).not.toHaveBeenCalled();
        expect(repo.linkGoogle).not.toHaveBeenCalled();
    });

    it('resolveGoogleUser refuses an unverified Google email', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);

        await expect(
            domain.resolveGoogleUser({ ...google, emailVerified: false }),
        ).rejects.toThrow(UsersGoogleEmailUnverifiedException);
        expect(repo.findOneByEmail).not.toHaveBeenCalled();
    });

    it('resolveGoogleUser links Google to the account with the same email and verifies it', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(aggregate());
        repo.findOneById.mockResolvedValue(
            aggregate({ googleSub: 'g1', emailVerifiedAt: now }),
        );

        const result = await domain.resolveGoogleUser(google);

        expect(result.user.id).toBe('u1');
        expect(repo.linkGoogle).toHaveBeenCalledWith(
            'u1',
            'g1',
            expect.anything(),
        );
        expect(repo.markEmailVerified).toHaveBeenCalledWith(
            'u1',
            now,
            expect.anything(),
        );
        expect(repo.create).not.toHaveBeenCalled();
    });
    it('resolveGoogleUser drops the password of an unverified account it takes over', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(
            aggregate({ passwordHash: 'squatter' }),
        );
        repo.findOneById.mockResolvedValue(
            aggregate({ googleSub: 'g1', emailVerifiedAt: now }),
        );

        await domain.resolveGoogleUser(google);

        expect(repo.setPassword).toHaveBeenCalledWith(
            'u1',
            null,
            expect.anything(),
        );
    });

    it('resolveGoogleUser keeps the password of a verified account', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(
            aggregate({ passwordHash: 'h', emailVerifiedAt: now }),
        );
        repo.findOneById.mockResolvedValue(
            aggregate({ googleSub: 'g1', emailVerifiedAt: now }),
        );

        await domain.resolveGoogleUser(google);

        expect(repo.linkGoogle).toHaveBeenCalledOnce();
        expect(repo.setPassword).not.toHaveBeenCalled();
        expect(repo.markEmailVerified).not.toHaveBeenCalled();
    });

    it('resolveGoogleUser refuses an email already linked to another Google subject', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(
            aggregate({ googleSub: 'other' }),
        );

        await expect(domain.resolveGoogleUser(google)).rejects.toThrow(
            UsersEmailTakenException,
        );
        expect(repo.linkGoogle).not.toHaveBeenCalled();
    });

    it('resolveGoogleUser creates a verified Google user for an unknown email', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(null);
        repo.create.mockResolvedValue(aggregate());

        await domain.resolveGoogleUser(google);

        expect(repo.create).toHaveBeenCalledWith(
            expect.objectContaining({ googleSub: 'g1', emailVerifiedAt: now }),
            expect.anything(),
        );
    });

    it.each([
        [{ lat: null, lng: null, timezone: null }],
        [{ lat: 36.7, lng: 3.0, timezone: null }],
    ])('requireLocation raises settingsIncomplete for %o', async settings => {
        repo.findOneById.mockResolvedValue(aggregate({}, settings));

        await expect(domain.requireLocation('u1')).rejects.toThrow(
            UsersSettingsIncompleteException,
        );
    });

    it('requireLocation returns the location when set', async () => {
        repo.findOneById.mockResolvedValue(
            aggregate(
                {},
                {
                    lat: 36.7,
                    lng: 3.0,
                    timezone: 'Africa/Algiers',
                    city: 'Algiers',
                    countryCode: 'DZ',
                },
            ),
        );

        await expect(domain.requireLocation('u1')).resolves.toEqual({
            lat: 36.7,
            lng: 3.0,
            timezone: 'Africa/Algiers',
            city: 'Algiers',
            countryCode: 'DZ',
        });
    });
});
