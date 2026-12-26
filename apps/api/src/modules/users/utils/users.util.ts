import { Injectable } from '@nestjs/common';
import type {
    CalcMethod,
    HighLatRule,
    Madhab,
    MeDto,
    MeSettingsUpdateResponse,
    Theme,
    Weekday,
} from '@tis3a/contracts';
import type {
    IUsers,
    IUsersSettings,
    IUsersSettingsUpdated,
} from '@modules/users/interfaces/users.interface';

@Injectable()
export class UsersUtil {
    /** Never exposes `passwordHash` or `googleSub`, only whether they are set. */
    mapMe(user: IUsers, settings: IUsersSettings): MeDto {
        return {
            id: user.id,
            email: user.email,
            emailVerified: user.emailVerifiedAt !== null,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            locale: user.locale,
            onboarded: user.onboardedAt !== null,
            hasPassword: user.passwordHash !== null,
            hasGoogle: user.googleSub !== null,
            settings: {
                lat: settings.lat,
                lng: settings.lng,
                city: settings.city,
                countryCode: settings.countryCode,
                timezone: settings.timezone,
                calcMethod: settings.calcMethod as CalcMethod,
                madhab: settings.madhab as Madhab,
                highLatRule: settings.highLatRule as HighLatRule,
                prayerOffsets: settings.prayerOffsets,
                daysOff: settings.daysOff as Weekday[],
                weekStartDow: settings.weekStartDow as Weekday,
                weekStartNext:
                    settings.weekStartDowNext !== null &&
                    settings.weekStartNextFrom !== null
                        ? {
                              dow: settings.weekStartDowNext as Weekday,
                              from: settings.weekStartNextFrom,
                          }
                        : null,
                weeklyTargetMinutes: settings.weeklyTargetMinutes,
                theme: settings.theme as Theme,
            },
        };
    }

    mapSettingsUpdate({
        user,
        settings,
        refetch,
    }: IUsersSettingsUpdated): MeSettingsUpdateResponse {
        return { ...this.mapMe(user, settings), refetch };
    }
}
