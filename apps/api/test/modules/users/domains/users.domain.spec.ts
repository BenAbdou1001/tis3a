import { CacheService } from '@common/cache/services/cache.service';
import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';
import { UsersEmailUnverifiedException } from '@modules/users/exceptions/users.email-unverified.exception';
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
        updateProfile: vi.fn(),
        updateSettings: vi.fn(),
        markOnboarded: vi.fn(),
        deleteOne: vi.fn(),
    };
    const database = {
        withTransaction: vi.fn((cb: (tx: object) => unknown) => cb({})),
    };
    const domain = new UsersDomain(
        repo as unknown as UsersRepository,
        database as unknown as DatabaseService,
        { now: () => now } as ClockService,
        new CacheService({ now: () => now } as ClockService),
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

    it('resolveGoogleUser links Google to the verified account with the same email', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(
            aggregate({ passwordHash: 'h', emailVerifiedAt: now }),
        );
        repo.findOneById.mockResolvedValue(
            aggregate({ googleSub: 'g1', emailVerifiedAt: now }),
        );

        const result = await domain.resolveGoogleUser(google);

        expect(result.user.id).toBe('u1');
        expect(repo.linkGoogle).toHaveBeenCalledWith('u1', 'g1');
        expect(repo.setPassword).not.toHaveBeenCalled();
        expect(repo.markEmailVerified).not.toHaveBeenCalled();
        expect(repo.create).not.toHaveBeenCalled();
    });

    it('resolveGoogleUser refuses to link an account whose email is not verified (pre-hijacking)', async () => {
        repo.findOneByGoogleSub.mockResolvedValue(null);
        repo.findOneByEmail.mockResolvedValue(
            aggregate({ passwordHash: 'squatter' }),
        );

        await expect(domain.resolveGoogleUser(google)).rejects.toThrow(
            UsersEmailUnverifiedException,
        );
        expect(repo.linkGoogle).not.toHaveBeenCalled();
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

    describe('prayer-times listeners', () => {
        const location = {
            lat: 35.7,
            lng: -0.6,
            city: 'Oran',
            countryCode: 'DZ',
            timezone: 'Africa/Algiers',
        };

        it('tells every listener after a location or calculation change is saved, never on other settings', async () => {
            const local = new UsersDomain(
                repo as unknown as UsersRepository,
                database as unknown as DatabaseService,
                { now: () => now } as ClockService,
                new CacheService({ now: () => now } as ClockService),
            );
            const listener = vi.fn().mockResolvedValue(undefined);
            local.onPrayerTimesChanged(listener);
            repo.findOneById.mockResolvedValue(aggregate());
            await local.updateSettings('u1', { theme: 'dark' });
            expect(listener).not.toHaveBeenCalled();

            await local.updateSettings('u1', { location });
            await local.updateSettings('u1', { calcMethod: 'mwl' });
            expect(listener).toHaveBeenCalledTimes(2);
            expect(listener).toHaveBeenCalledWith('u1');
            // told only after the change is written
            expect(
                repo.updateSettings.mock.invocationCallOrder[1],
            ).toBeLessThan(listener.mock.invocationCallOrder[0] ?? 0);
        });

        it('keeps the saved change when a listener fails', async () => {
            const local = new UsersDomain(
                repo as unknown as UsersRepository,
                database as unknown as DatabaseService,
                { now: () => now } as ClockService,
                new CacheService({ now: () => now } as ClockService),
            );
            local.onPrayerTimesChanged(() => Promise.reject(new Error('down')));
            repo.findOneById.mockResolvedValue(aggregate());

            const updated = await local.updateSettings('u1', { location });

            expect(updated.refetch).toEqual(['today', 'days']);
            expect(repo.updateSettings).toHaveBeenCalled();
        });
    });

    it('findLocation returns null without a location, instead of throwing', async () => {
        repo.findOneById.mockResolvedValue(
            aggregate({}, { lat: null, lng: null, timezone: null }),
        );

        expect(await domain.findLocation('u1')).toBeNull();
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

    describe('updateMe', () => {
        it('writes the profile fields and the theme together, then reads the user back', async () => {
            repo.findOneById.mockResolvedValue(aggregate());

            await domain.updateMe('u1', {
                displayName: 'B',
                locale: 'ar',
                theme: 'dark',
            });

            expect(repo.updateProfile).toHaveBeenCalledWith(
                'u1',
                { displayName: 'B', locale: 'ar' },
                expect.anything(),
            );
            expect(repo.updateSettings).toHaveBeenCalledWith(
                'u1',
                { theme: 'dark' },
                expect.anything(),
            );
        });

        it('writes nothing for an empty change', async () => {
            repo.findOneById.mockResolvedValue(aggregate());

            await domain.updateMe('u1', {});

            expect(repo.updateProfile).not.toHaveBeenCalled();
            expect(repo.updateSettings).not.toHaveBeenCalled();
        });

        it('skips the settings write when only the name changes', async () => {
            repo.findOneById.mockResolvedValue(aggregate());

            await domain.updateMe('u1', { displayName: 'B' });

            expect(repo.updateSettings).not.toHaveBeenCalled();
        });
    });

    describe('updateSettings', () => {
        it('flattens the location into columns and asks clients to reload', async () => {
            repo.findOneById.mockResolvedValue(aggregate());
            const location = {
                lat: 36.7,
                lng: 3,
                city: 'Algiers',
                countryCode: 'DZ',
                timezone: 'Africa/Algiers',
            };

            const answer = await domain.updateSettings('u1', {
                location,
                weeklyTargetMinutes: 600,
            });

            expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                ...location,
                weeklyTargetMinutes: 600,
            });
            expect(answer.refetch).toEqual(['today', 'days']);
        });

        it.each(['calcMethod', 'madhab', 'highLatRule'] as const)(
            'asks clients to reload after a %s change',
            async key => {
                repo.findOneById.mockResolvedValue(aggregate());
                const value = {
                    calcMethod: 'mwl',
                    madhab: 'hanafi',
                    highLatRule: 'twilight_angle',
                }[key];

                const answer = await domain.updateSettings('u1', {
                    [key]: value,
                });

                expect(answer.refetch).toEqual(['today', 'days']);
            },
        );

        it('reloads after a days-off change, but tells no prayer-times listener', async () => {
            repo.findOneById.mockResolvedValue(aggregate());
            const listener = vi.fn();
            domain.onPrayerTimesChanged(listener);

            const off = await domain.updateSettings('u1', { daysOff: [4] });
            expect(off.refetch).toEqual(['today', 'days']);
            expect(listener).not.toHaveBeenCalled();

            await domain.updateSettings('u1', {
                prayerOffsets: {
                    fajr: 1,
                    dhuhr: 0,
                    asr: 0,
                    maghrib: 0,
                    isha: 0,
                },
            });
            expect(listener).toHaveBeenCalledWith('u1');
        });

        it('asks for no reload when only week start, target or theme change', async () => {
            repo.findOneById.mockResolvedValue(aggregate());

            const answer = await domain.updateSettings('u1', {
                weekStartDow: 5,
                weeklyTargetMinutes: 900,
                theme: 'dark',
            });

            expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                weekStartDow: 5,
                weekStartDowNext: null,
                weekStartNextFrom: null,
                weeklyTargetMinutes: 900,
                theme: 'dark',
            });
            expect(answer.refetch).toEqual([]);
        });

        describe('week start (A1.8 FR-04)', () => {
            // Today is Sunday 2026-12-13 in Algiers, the last day of the Monday week from 2026-12-07.
            const algiers = { timezone: 'Africa/Algiers', weekStartDow: 0 };
            const withPlans = (latest: string | null) => {
                const local = new UsersDomain(
                    repo as unknown as UsersRepository,
                    database as unknown as DatabaseService,
                    { now: () => now } as ClockService,
                    new CacheService({ now: () => now } as ClockService),
                );
                local.useLastPlannedWeek(async () => latest);

                return local;
            };

            it('waits for the planned week to end, the days before the new start day forming a short week', async () => {
                repo.findOneById.mockResolvedValue(aggregate({}, algiers));

                await withPlans('2026-12-07').updateSettings('u1', {
                    weekStartDow: 5,
                });

                expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                    weekStartDow: 0,
                    weekStartDowNext: 5,
                    weekStartNextFrom: '2026-12-19',
                });
            });

            it('waits for next week too when it is already planned', async () => {
                repo.findOneById.mockResolvedValue(aggregate({}, algiers));

                await withPlans('2026-12-14').updateSettings('u1', {
                    weekStartDow: 5,
                });

                expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                    weekStartDow: 0,
                    weekStartDowNext: 5,
                    weekStartNextFrom: '2026-12-26',
                });
            });

            it('applies at once when no week from today on is planned', async () => {
                repo.findOneById.mockResolvedValue(aggregate({}, algiers));

                await withPlans('2026-11-30').updateSettings('u1', {
                    weekStartDow: 5,
                });

                expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                    weekStartDow: 5,
                    weekStartDowNext: null,
                    weekStartNextFrom: null,
                });
            });

            it('applies at once when the planned weeks already start on the chosen day', async () => {
                // Weeks were moved to Saturday at once (before A1.8 FR-04), hiding the Monday plan from 2026-12-07.
                repo.findOneById.mockResolvedValue(
                    aggregate({}, { ...algiers, weekStartDow: 5 }),
                );

                await withPlans('2026-12-07').updateSettings('u1', {
                    weekStartDow: 0,
                });

                expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                    weekStartDow: 0,
                    weekStartDowNext: null,
                    weekStartNextFrom: null,
                });
            });

            it('drops a waiting change when the current day is chosen again', async () => {
                repo.findOneById.mockResolvedValue(
                    aggregate(
                        {},
                        {
                            ...algiers,
                            weekStartDowNext: 5,
                            weekStartNextFrom: '2026-12-19',
                        },
                    ),
                );

                await withPlans('2026-12-07').updateSettings('u1', {
                    weekStartDow: 0,
                });

                expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                    weekStartDow: 0,
                    weekStartDowNext: null,
                    weekStartNextFrom: null,
                });
            });

            // Joined on Sunday 2026-12-13 (today); the first week runs to the day before the first Friday.
            const firstWeek = {
                ...algiers,
                weekStartDow: 6,
                weekStartDowNext: 4,
                weekStartNextFrom: '2026-12-18',
            };

            it.each([
                ['not planned', null, '2026-12-16'],
                ['planned to Thursday 17', '2026-12-13', '2026-12-23'],
            ])(
                'keeps the first week starting on the day of joining when another day is chosen (%s)',
                async (_name, latest, from) => {
                    repo.findOneById.mockResolvedValue(
                        aggregate({ onboardedAt: now }, firstWeek),
                    );

                    await withPlans(latest).updateSettings('u1', {
                        weekStartDow: 2,
                    });

                    expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                        weekStartDow: 6,
                        weekStartDowNext: 2,
                        weekStartNextFrom: from,
                    });
                },
            );

            it('builds on a waiting change that already applied', async () => {
                repo.findOneById.mockResolvedValue(
                    aggregate(
                        {},
                        {
                            ...algiers,
                            weekStartDow: 2,
                            weekStartDowNext: 0,
                            weekStartNextFrom: '2026-12-07',
                        },
                    ),
                );

                await withPlans('2026-12-07').updateSettings('u1', {
                    weekStartDow: 5,
                });

                expect(repo.updateSettings).toHaveBeenCalledWith('u1', {
                    weekStartDow: 0,
                    weekStartDowNext: 5,
                    weekStartNextFrom: '2026-12-19',
                });
            });
        });

        it('writes nothing for an empty change', async () => {
            repo.findOneById.mockResolvedValue(aggregate());

            const answer = await domain.updateSettings('u1', {});

            expect(repo.updateSettings).not.toHaveBeenCalled();
            expect(answer.refetch).toEqual([]);
        });

        it('throws when the user is missing', async () => {
            repo.findOneById.mockResolvedValue(null);

            await expect(
                domain.updateSettings('x', { theme: 'dark' }),
            ).rejects.toThrow(UsersNotFoundException);
        });
    });

    describe('completeOnboarding', () => {
        const located = {
            lat: 36.7,
            lng: 3.0,
            timezone: 'Africa/Algiers',
        };

        it('refuses without a location and marks nothing', async () => {
            repo.findOneById.mockResolvedValue(
                aggregate({ onboardedAt: null }),
            );

            await expect(domain.completeOnboarding('u1')).rejects.toThrow(
                UsersSettingsIncompleteException,
            );
            expect(repo.markOnboarded).not.toHaveBeenCalled();
        });

        it('marks the time of the clock once a location is set', async () => {
            repo.findOneById.mockResolvedValue(
                aggregate(
                    { onboardedAt: null },
                    { ...located, weekStartDow: 0, weekStartDowNext: null },
                ),
            );

            await domain.completeOnboarding('u1');

            expect(repo.markOnboarded).toHaveBeenCalledWith('u1', now, {});
        });

        // Today is Sunday 2026-12-13 in Algiers.
        it.each([
            ['Friday, 5 days on', 4, 6, 4, '2026-12-18'],
            ['Monday, the next day', 0, 6, 0, '2026-12-14'],
            ['Sunday, today: a full week', 6, 6, null, null],
        ])(
            'starts the first week today when weeks start on %s',
            async (_name, chosen, weekStartDow, next, from) => {
                repo.findOneById.mockResolvedValue(
                    aggregate(
                        { onboardedAt: null },
                        {
                            ...located,
                            weekStartDow: chosen,
                            weekStartDowNext: null,
                            weekStartNextFrom: null,
                        },
                    ),
                );

                await domain.completeOnboarding('u1');

                expect(repo.updateSettings).toHaveBeenCalledWith(
                    'u1',
                    {
                        weekStartDow,
                        weekStartDowNext: next,
                        weekStartNextFrom: from,
                    },
                    {},
                );
            },
        );

        it('keeps the first completion time when repeated', async () => {
            repo.findOneById.mockResolvedValue(
                aggregate({ onboardedAt: new Date('2026-01-01') }, located),
            );

            await domain.completeOnboarding('u1');

            expect(repo.markOnboarded).not.toHaveBeenCalled();
        });
    });

    describe('deleteAccount', () => {
        it('deletes the user row', async () => {
            repo.deleteOne.mockResolvedValue(true);
            await domain.deleteAccount('u1');
            expect(repo.deleteOne).toHaveBeenCalledWith('u1');
        });

        it('throws UsersNotFoundException when there was no user', async () => {
            repo.deleteOne.mockResolvedValue(false);
            await expect(domain.deleteAccount('u1')).rejects.toThrow(
                UsersNotFoundException,
            );
        });
    });
});
