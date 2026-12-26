import type {
    IUsers,
    IUsersSettings,
} from '@modules/users/interfaces/users.interface';
import { UsersUtil } from '@modules/users/utils/users.util';

const user: IUsers = {
    id: '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11',
    email: 'a@example.com',
    emailVerifiedAt: new Date('2026-01-01T00:00:00Z'),
    displayName: 'A',
    avatarUrl: null,
    googleSub: 'google-sub',
    passwordHash: 'scrypt$secret',
    locale: 'ar',
    onboardedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
};
const settings: IUsersSettings = {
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
};

describe('UsersUtil.mapMe', () => {
    const util = new UsersUtil();

    it('exposes flags, never the hash or the Google subject', () => {
        const me = util.mapMe(user, settings);

        expect(me).toMatchObject({
            emailVerified: true,
            onboarded: false,
            hasPassword: true,
            hasGoogle: true,
        });
        expect(JSON.stringify(me)).not.toContain('scrypt$secret');
        expect(JSON.stringify(me)).not.toContain('google-sub');
    });

    it('reports a Google-only, onboarded, unverified account', () => {
        const me = util.mapMe(
            {
                ...user,
                passwordHash: null,
                emailVerifiedAt: null,
                onboardedAt: new Date(),
            },
            settings,
        );

        expect(me).toMatchObject({
            emailVerified: false,
            onboarded: true,
            hasPassword: false,
        });
    });

    it('carries the settings defaults', () => {
        expect(util.mapMe(user, settings).settings).toMatchObject({
            calcMethod: 'isna',
            madhab: 'shafi',
            weekStartDow: 0,
            weeklyTargetMinutes: 1140,
        });
    });
});
