import { Injectable, Logger } from '@nestjs/common';
import type { Theme, Weekday } from '@tis3a/contracts';
import { CacheService } from '@common/cache/services/cache.service';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate } from '@common/clock/utils/clock.util';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import {
    shiftDate,
    weekdayOf,
    weekStarting,
    weekStartOf,
} from '@common/prayer/utils/prayer.week.util';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';
import { UsersEmailUnverifiedException } from '@modules/users/exceptions/users.email-unverified.exception';
import { UsersGoogleEmailUnverifiedException } from '@modules/users/exceptions/users.google-email-unverified.exception';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import { UsersSettingsIncompleteException } from '@modules/users/exceptions/users.settings-incomplete.exception';
import type {
    IUsersCreate,
    IUsersGoogleProfile,
    IUsersLastPlannedWeek,
    IUsersLocation,
    IUsersPrayerTimesListener,
    IUsersSettings,
    IUsersSettingsChange,
    IUsersSettingsUpdate,
    IUsersSettingsUpdated,
    IUsersWithSettings,
} from '@modules/users/interfaces/users.interface';
import { UsersRepository } from '@modules/users/repositories/users.repository';

/** The settings that move the prayer times: a change to any of them reaches the prayer-times listeners. */
const PrayerTimesKeys = [
    'location',
    'calcMethod',
    'madhab',
    'highLatRule',
    'prayerOffsets',
];

@Injectable()
export class UsersDomain {
    private readonly logger = new Logger(UsersDomain.name);
    private readonly prayerTimesListeners: IUsersPrayerTimesListener[] = [];
    private lastPlannedWeek?: IUsersLastPlannedWeek;

    constructor(
        private readonly usersRepository: UsersRepository,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
        private readonly cacheService: CacheService,
    ) {}

    /** A failing listener is logged and never undoes the saved change; its own reconciliation repairs it. */
    private async notifyPrayerTimesChanged(userId: string): Promise<void> {
        await Promise.all(
            this.prayerTimesListeners.map(async listener => {
                try {
                    await listener(userId);
                } catch (error) {
                    this.logger.warn(
                        `Prayer-times listener failed for user ${userId}: ${(error as Error).message}`,
                    );
                }
            }),
        );
    }

    /**
     * A1.8 FR-04: the week-start columns after choosing `weekStartDow`. A change that already applied is folded in
     * first. With a week from today on planned on another day, the change waits: it applies from the first
     * `weekStartDow` day after the latest planned week, and the days before it form one short week. Otherwise it
     * applies at once, except that no week starts before `joined` (the day onboarding ended): the first week runs from
     * that day to the day before the first `weekStartDow` day, so a new user plans only the days that are left.
     * shortcut: only the latest change is kept, so weeks before an earlier change are read on the newer alignment;
     * keep a history of changes if past weeks must stay browsable across two changes.
     */
    private async weekStartColumns(
        userId: string,
        settings: IUsersSettings,
        weekStartDow: number,
        onboardedAt: Date | null,
    ): Promise<IUsersSettingsUpdate> {
        const today =
            settings.timezone &&
            localDate(this.clockService.now(), settings.timezone);
        const latest = today ? await this.lastPlannedWeek?.(userId) : null;
        const pending = settings.weekStartNextFrom;
        // The waiting change counts as applied once its day came or a week on it is planned.
        const current =
            pending !== null &&
            ((today && today >= pending) || (latest && latest >= pending))
                ? (settings.weekStartDowNext ?? settings.weekStartDow)
                : settings.weekStartDow;
        const plannedThrough = latest && weekStarting(latest, settings).end;
        // At once when no week from today on is planned, or when the planned weeks already start on the chosen day
        // (choosing it again re-aligns weeks with a plan that an earlier change hid).
        if (
            weekStartDow === current ||
            !today ||
            !latest ||
            !plannedThrough ||
            plannedThrough < today ||
            weekStartOf(latest, weekStartDow as Weekday) === latest
        ) {
            const joined =
                onboardedAt &&
                settings.timezone &&
                localDate(onboardedAt, settings.timezone);
            const chosenStart =
                today && weekStartOf(today, weekStartDow as Weekday);
            if (
                joined &&
                chosenStart &&
                chosenStart < joined &&
                (!latest || latest >= joined)
            ) {
                const after = shiftDate(joined, 7);

                return {
                    weekStartDow: weekdayOf(joined) ?? weekStartDow,
                    weekStartDowNext: weekStartDow,
                    weekStartNextFrom:
                        after && weekStartOf(after, weekStartDow as Weekday),
                };
            }

            return {
                weekStartDow,
                weekStartDowNext: null,
                weekStartNextFrom: null,
            };
        }
        const after = shiftDate(plannedThrough, 7);

        return {
            weekStartDow: current,
            weekStartDowNext: weekStartDow,
            // The latest `weekStartDow` day up to a week after the planned week: the first one after it.
            weekStartNextFrom:
                after && weekStartOf(after, weekStartDow as Weekday),
        };
    }

    private async createOrThrow(
        values: IUsersCreate,
    ): Promise<IUsersWithSettings> {
        const created = await this.databaseService.withTransaction(tx =>
            this.usersRepository.create(values, tx),
        );
        if (!created) {
            throw new UsersEmailTakenException();
        }

        return created;
    }

    async getOneById(id: string): Promise<IUsersWithSettings> {
        const found = await this.cacheService.once(`users:${id}`, () =>
            this.usersRepository.findOneById(id),
        );
        if (!found) {
            throw new UsersNotFoundException();
        }

        return found;
    }

    async findOneByEmail(email: string): Promise<IUsersWithSettings | null> {
        return this.usersRepository.findOneByEmail(email);
    }

    /** One email per account, whatever its case. */
    async createWithPassword(
        values: IUsersCreate & { passwordHash: string },
    ): Promise<IUsersWithSettings> {
        return this.createOrThrow(values);
    }

    async setPassword(
        userId: string,
        passwordHash: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.usersRepository.setPassword(userId, passwordHash, tx);
    }

    /** Keeps the first verification time when the email is already verified. */
    async markEmailVerified(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        const found = await this.usersRepository.findOneById(userId, tx);
        if (found && found.user.emailVerifiedAt === null) {
            await this.usersRepository.markEmailVerified(
                userId,
                this.clockService.now(),
                tx,
            );
        }
    }

    /** The same verified email is one user: an existing account gets Google linked instead of a second one. */
    async resolveGoogleUser(
        profile: IUsersGoogleProfile,
    ): Promise<IUsersWithSettings> {
        const bySub = await this.usersRepository.findOneByGoogleSub(
            profile.sub,
        );
        if (bySub) {
            return bySub;
        }
        if (!profile.emailVerified) {
            throw new UsersGoogleEmailUnverifiedException();
        }
        const byEmail = await this.usersRepository.findOneByEmail(
            profile.email,
        );
        if (!byEmail) {
            return this.createOrThrow({
                email: profile.email,
                displayName: profile.displayName,
                avatarUrl: profile.avatarUrl,
                googleSub: profile.sub,
                emailVerifiedAt: this.clockService.now(),
            });
        }

        if (byEmail.user.googleSub !== null) {
            // the email already belongs to another Google identity: never silently re-link it
            throw new UsersEmailTakenException();
        }

        if (byEmail.user.emailVerifiedAt === null) {
            // nobody proved owning this email, so its password may be a squatter's (pre-hijacking):
            // the owner signs in with the password and verifies the email before Google can be linked
            throw new UsersEmailUnverifiedException();
        }
        const { id } = byEmail.user;
        await this.usersRepository.linkGoogle(id, profile.sub);

        return this.getOneById(id);
    }

    /** Profile fields and the theme change together or not at all; an empty change reads and returns the user. */
    async updateMe(
        userId: string,
        changes: { displayName?: string; locale?: string; theme?: Theme },
    ): Promise<IUsersWithSettings> {
        const { theme, ...profile } = changes;
        await this.databaseService.withTransaction(async tx => {
            if (Object.keys(profile).length > 0) {
                await this.usersRepository.updateProfile(userId, profile, tx);
            }
            if (theme !== undefined) {
                await this.usersRepository.updateSettings(
                    userId,
                    { theme },
                    tx,
                );
            }
        });

        return this.getOneById(userId);
    }

    /**
     * Writes the given settings in one statement and flattens `location` into its columns. `refetch` names what a
     * client reloads: what moves the prayer times moves the blocks, and the days off change what the blocks are for.
     */
    async updateSettings(
        userId: string,
        changes: IUsersSettingsChange,
    ): Promise<IUsersSettingsUpdated> {
        const { location, weekStartDow, ...rest } = changes;
        const values: IUsersSettingsUpdate = { ...rest, ...location };
        if (weekStartDow !== undefined) {
            const { user, settings } = await this.getOneById(userId);
            Object.assign(
                values,
                await this.weekStartColumns(
                    userId,
                    settings,
                    weekStartDow,
                    user.onboardedAt,
                ),
            );
        }
        if (Object.keys(values).length > 0) {
            await this.usersRepository.updateSettings(userId, values);
        }
        const timesChanged = PrayerTimesKeys.some(key => key in changes);
        if (timesChanged) {
            await this.notifyPrayerTimesChanged(userId);
        }
        const refetch =
            timesChanged || 'daysOff' in changes
                ? (['today', 'days'] as const)
                : [];

        return { ...(await this.getOneById(userId)), refetch: [...refetch] };
    }

    /**
     * Needs a location only: the first plan is made later, from Week. The first week starts today (`weekStartColumns`).
     * Repeating it keeps the first completion time.
     */
    async completeOnboarding(userId: string): Promise<IUsersWithSettings> {
        const found = await this.getOneById(userId);
        if (found.user.onboardedAt !== null) {
            return found;
        }
        await this.requireLocation(userId);
        const at = this.clockService.now();
        const { settings } = found;
        const columns = await this.weekStartColumns(
            userId,
            settings,
            settings.weekStartDowNext ?? settings.weekStartDow,
            at,
        );
        await this.databaseService.withTransaction(async tx => {
            await this.usersRepository.updateSettings(userId, columns, tx);
            await this.usersRepository.markOnboarded(userId, at, tx);
        });

        return this.getOneById(userId);
    }

    /** Starting fresh: onboarding is asked again. The account and its settings stay. */
    async restartOnboarding(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.usersRepository.markOnboarded(userId, null, tx);
    }

    /**
     * Registers a listener for prayer-times changes. A module that depends on `users` (reminders) subscribes here at
     * bootstrap, so `users` never imports it (no cycle in the module map).
     */
    onPrayerTimesChanged(listener: IUsersPrayerTimesListener): void {
        this.prayerTimesListeners.push(listener);
    }

    /** Registers where the latest plan is read from (the plans module, which depends on `users`, at bootstrap). */
    useLastPlannedWeek(provider: IUsersLastPlannedWeek): void {
        this.lastPlannedWeek = provider;
    }

    /** The saved location, or `null` before onboarding sets it. */
    async findLocation(userId: string): Promise<IUsersLocation | null> {
        const { settings } = await this.getOneById(userId);
        const { lat, lng, timezone } = settings;
        if (lat === null || lng === null || timezone === null) {
            return null;
        }

        return {
            lat,
            lng,
            timezone,
            city: settings.city,
            countryCode: settings.countryCode,
        };
    }

    async requireLocation(userId: string): Promise<IUsersLocation> {
        const location = await this.findLocation(userId);
        if (!location) {
            throw new UsersSettingsIncompleteException();
        }

        return location;
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.usersRepository.findAllForExport(userId);
    }

    /** Deletes the user and every owned row (foreign keys cascade from `users`, TR-06). */
    async deleteAccount(userId: string): Promise<void> {
        if (!(await this.usersRepository.deleteOne(userId))) {
            throw new UsersNotFoundException();
        }
    }
}
