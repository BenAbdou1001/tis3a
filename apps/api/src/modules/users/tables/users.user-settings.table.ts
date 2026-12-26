import { sql } from 'drizzle-orm';
import {
    char,
    check,
    date,
    integer,
    jsonb,
    numeric,
    pgEnum,
    pgTable,
    smallint,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import type { Prayer } from '@tis3a/contracts';
import { usersTable } from '@modules/users/tables/users.table';

export const calcMethodEnum = pgEnum('calc_method_enum', [
    'isna',
    'mwl',
    'egyptian',
    'umm_al_qura',
    'karachi',
    'dubai',
    'kuwait',
    'qatar',
    'singapore',
    'turkey',
    'tehran',
    'moonsighting',
    'algeria',
]);
export const madhabEnum = pgEnum('madhab_enum', ['shafi', 'hanafi']);
export const highLatRuleEnum = pgEnum('high_lat_rule_enum', [
    'middle_of_the_night',
    'seventh_of_the_night',
    'twilight_angle',
]);

export const userSettingsTable = pgTable(
    'user_settings',
    {
        userId: uuid('user_id')
            .primaryKey()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        lat: numeric('lat', { precision: 8, scale: 5, mode: 'number' }),
        lng: numeric('lng', { precision: 8, scale: 5, mode: 'number' }),
        city: text('city'),
        countryCode: char('country_code', { length: 2 }),
        timezone: text('timezone'),
        calcMethod: calcMethodEnum('calc_method').notNull().default('isna'),
        madhab: madhabEnum('madhab').notNull().default('shafi'),
        highLatRule: highLatRuleEnum('high_lat_rule')
            .notNull()
            .default('middle_of_the_night'),
        /** Minutes added to each computed time to match the user's mosque. */
        prayerOffsets: jsonb('prayer_offsets')
            .$type<Record<Prayer, number>>()
            .notNull()
            .default({ fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }),
        /** Weekdays without focus (0 = Monday … 6 = Sunday). */
        daysOff: smallint('days_off').array().notNull().default([]),
        weekStartDow: smallint('week_start_dow').notNull().default(0),
        /** A1.8 FR-04: a week-start change waiting for the planned weeks to end; it applies from `weekStartNextFrom`. */
        weekStartDowNext: smallint('week_start_dow_next'),
        weekStartNextFrom: date('week_start_next_from'),
        weeklyTargetMinutes: integer('weekly_target_minutes')
            .notNull()
            .default(1140),
        theme: text('theme').notNull().default('system'),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'user_settings_week_start_dow',
            sql`${table.weekStartDow} between 0 and 6`,
        ),
        check(
            'user_settings_week_start_dow_next',
            sql`${table.weekStartDowNext} between 0 and 6`,
        ),
        check(
            'user_settings_week_start_next',
            sql`(${table.weekStartDowNext} is null) = (${table.weekStartNextFrom} is null)`,
        ),
        check(
            'user_settings_weekly_target',
            sql`${table.weeklyTargetMinutes} between 60 and 4200`,
        ),
        check(
            'user_settings_theme',
            sql`${table.theme} in ('light', 'dark', 'system')`,
        ),
    ],
);
