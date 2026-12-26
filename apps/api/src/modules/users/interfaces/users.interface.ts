import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { usersTable } from '@modules/users/tables/users.table';
import type { userSettingsTable } from '@modules/users/tables/users.user-settings.table';

export type IUsers = InferSelectModel<typeof usersTable>;
export type IUsersSettings = InferSelectModel<typeof userSettingsTable>;

/** A user with its 1:1 settings row. */
export interface IUsersWithSettings {
    user: IUsers;
    settings: IUsersSettings;
}

export type IUsersCreate = Pick<
    InferInsertModel<typeof usersTable>,
    | 'email'
    | 'displayName'
    | 'avatarUrl'
    | 'googleSub'
    | 'passwordHash'
    | 'emailVerifiedAt'
    | 'locale'
>;

export type IUsersProfileUpdate = Partial<
    Pick<IUsers, 'displayName' | 'avatarUrl' | 'locale'>
>;

export type IUsersSettingsUpdate = Partial<
    Omit<IUsersSettings, 'userId' | 'updatedAt'>
>;

/** What PUT /v1/me/settings may change; the location fields come together. */
export type IUsersSettingsChange = Partial<
    Pick<
        IUsersSettings,
        | 'calcMethod'
        | 'madhab'
        | 'highLatRule'
        | 'prayerOffsets'
        | 'daysOff'
        | 'weekStartDow'
        | 'weeklyTargetMinutes'
        | 'theme'
    >
> & { location?: IUsersLocationInput };

export type IUsersLocationInput = {
    lat: number;
    lng: number;
    city: string;
    countryCode: string;
    timezone: string;
};

/** The user after a settings change, with the queries a client reloads. */
export interface IUsersSettingsUpdated extends IUsersWithSettings {
    refetch: ('today' | 'days')[];
}

/** What GET /v1/avatars/:key.jpg needs of the Express response. */
export interface IUsersImageWriter {
    setHeader(name: string, value: string): void;
    send(body: Buffer): void;
}

/** Location every prayer calculation needs. */
export interface IUsersLocation {
    lat: number;
    lng: number;
    timezone: string;
    city: string | null;
    countryCode: string | null;
}

export interface IUsersGoogleProfile {
    sub: string;
    email: string;
    emailVerified: boolean;
    displayName: string;
    avatarUrl: string | null;
}

/** Told, after the change is saved, that a user's prayer times changed (location, method, madhab, high-latitude rule, offsets). */
export type IUsersPrayerTimesListener = (userId: string) => Promise<void>;

/** The week start of the user's latest plan, or `null` (registered by the plans module). */
export type IUsersLastPlannedWeek = (userId: string) => Promise<string | null>;
