import { Injectable, Logger } from '@nestjs/common';
import type { Theme } from '@tis3a/contracts';
import { CacheService } from '@common/cache/services/cache.service';
import { ClockService } from '@common/clock/services/clock.service';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';
import { UsersEmailUnverifiedException } from '@modules/users/exceptions/users.email-unverified.exception';
import { UsersGoogleEmailUnverifiedException } from '@modules/users/exceptions/users.google-email-unverified.exception';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import { UsersSettingsIncompleteException } from '@modules/users/exceptions/users.settings-incomplete.exception';
import type {
    IUsersCreate,
    IUsersGoogleProfile,
    IUsersLocation,
    IUsersOnboardingCheck,
    IUsersPrayerTimesListener,
    IUsersSettingsChange,
    IUsersSettingsUpdated,
    IUsersWithSettings,
} from '@modules/users/interfaces/users.interface';
import { UsersRepository } from '@modules/users/repositories/users.repository';

/** The settings that move the prayer times: a change to any of them reaches the prayer-times listeners. */
const PrayerTimesKeys = ['location', 'calcMethod', 'madhab', 'highLatRule'];

@Injectable()
export class UsersDomain {
    private readonly logger = new Logger(UsersDomain.name);
    private readonly prayerTimesListeners: IUsersPrayerTimesListener[] = [];
    private onboardingCheck?: IUsersOnboardingCheck;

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
     * client reloads: prayer times and blocks depend on the location, method, madhab and high-latitude rule only.
     */
    async updateSettings(
        userId: string,
        changes: IUsersSettingsChange,
    ): Promise<IUsersSettingsUpdated> {
        const { location, ...rest } = changes;
        const values = { ...rest, ...location };
        if (Object.keys(values).length > 0) {
            await this.usersRepository.updateSettings(userId, values);
        }
        const timesChanged = PrayerTimesKeys.some(key => key in changes);
        if (timesChanged) {
            await this.notifyPrayerTimesChanged(userId);
        }
        const refetch = timesChanged ? (['today', 'days'] as const) : [];

        return { ...(await this.getOneById(userId)), refetch: [...refetch] };
    }

    /** Needs a location and passes the registered check (a plan). Repeating it keeps the first completion time. */
    async completeOnboarding(userId: string): Promise<IUsersWithSettings> {
        const found = await this.getOneById(userId);
        if (found.user.onboardedAt !== null) {
            return found;
        }
        await this.requireLocation(userId);
        await this.onboardingCheck?.(userId);
        await this.usersRepository.markOnboarded(
            userId,
            this.clockService.now(),
        );

        return this.getOneById(userId);
    }

    /**
     * Registers a listener for prayer-times changes. A module that depends on `users` (reminders) subscribes here at
     * bootstrap, so `users` never imports it (no cycle in the module map).
     */
    onPrayerTimesChanged(listener: IUsersPrayerTimesListener): void {
        this.prayerTimesListeners.push(listener);
    }

    /**
     * Registers the check onboarding completion also needs. The plans module (which depends on `users`) registers
     * "has a plan" at bootstrap, so `users` never imports it; the check throws to refuse.
     */
    useOnboardingCheck(check: IUsersOnboardingCheck): void {
        this.onboardingCheck = check;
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
