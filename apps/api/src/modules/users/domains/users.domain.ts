import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import { DatabaseService } from '@common/database/services/database.service';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';
import { UsersGoogleEmailUnverifiedException } from '@modules/users/exceptions/users.google-email-unverified.exception';
import { UsersNotFoundException } from '@modules/users/exceptions/users.not-found.exception';
import { UsersSettingsIncompleteException } from '@modules/users/exceptions/users.settings-incomplete.exception';
import type {
    IUsersCreate,
    IUsersGoogleProfile,
    IUsersLocation,
    IUsersWithSettings,
} from '@modules/users/interfaces/users.interface';
import { UsersRepository } from '@modules/users/repositories/users.repository';

@Injectable()
export class UsersDomain {
    constructor(
        private readonly usersRepository: UsersRepository,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
    ) {}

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
        const found = await this.usersRepository.findOneById(id);
        if (!found) {
            throw new UsersNotFoundException();
        }

        return found;
    }

    /** One email per account, whatever its case. */
    async createWithPassword(
        values: IUsersCreate & { passwordHash: string },
    ): Promise<IUsersWithSettings> {
        return this.createOrThrow(values);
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

        return this.databaseService.withTransaction(async tx => {
            const { id } = byEmail.user;
            await this.usersRepository.linkGoogle(id, profile.sub, tx);
            if (!byEmail.user.emailVerifiedAt) {
                // nobody ever proved owning this email, so its password may be a squatter's (pre-hijacking): drop it
                await this.usersRepository.setPassword(id, null, tx);
                await this.usersRepository.markEmailVerified(
                    id,
                    this.clockService.now(),
                    tx,
                );
            }
            const linked = await this.usersRepository.findOneById(id, tx);
            if (!linked) {
                throw new UsersNotFoundException();
            }

            return linked;
        });
    }

    async requireLocation(userId: string): Promise<IUsersLocation> {
        const { settings } = await this.getOneById(userId);
        const { lat, lng, timezone } = settings;
        if (lat === null || lng === null || timezone === null) {
            throw new UsersSettingsIncompleteException();
        }

        return {
            lat,
            lng,
            timezone,
            city: settings.city,
            countryCode: settings.countryCode,
        };
    }
}
