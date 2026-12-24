import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { EnumDaypartsStatusCodeError } from '@modules/dayparts/enums/dayparts.status-code.enum';
import { EnumNotesStatusCodeError } from '@modules/notes/enums/notes.status-code.enum';
import { EnumAccountStatusCodeError } from '@modules/account/enums/account.status-code.enum';
import { EnumInsightsStatusCodeError } from '@modules/insights/enums/insights.status-code.enum';
import { EnumClosesStatusCodeError } from '@modules/closes/enums/closes.status-code.enum';
import { EnumHabitsStatusCodeError } from '@modules/habits/enums/habits.status-code.enum';
import { EnumReviewsStatusCodeError } from '@modules/reviews/enums/reviews.status-code.enum';
import { EnumWeeksStatusCodeError } from '@modules/weeks/enums/weeks.status-code.enum';
import { EnumTodayStatusCodeError } from '@modules/today/enums/today.status-code.enum';
import { EnumSessionsStatusCodeError } from '@modules/sessions/enums/sessions.status-code.enum';
import { EnumPlansStatusCodeError } from '@modules/plans/enums/plans.status-code.enum';
import { EnumTasksStatusCodeError } from '@modules/tasks/enums/tasks.status-code.enum';
import { EnumAreasStatusCodeError } from '@modules/areas/enums/areas.status-code.enum';
import { EnumRemindersStatusCodeError } from '@modules/reminders/enums/reminders.status-code.enum';
import { EnumDaysStatusCodeError } from '@modules/days/enums/days.status-code.enum';
import { EnumBlocksStatusCodeError } from '@modules/blocks/enums/blocks.status-code.enum';
import { EnumLocationsStatusCodeError } from '@modules/locations/enums/locations.status-code.enum';
import { EnumAuthStatusCodeError } from '@modules/auth/enums/auth.status-code.enum';
import { EnumUsersStatusCodeError } from '@modules/users/enums/users.status-code.enum';
import { EnumHealthStatusCodeError } from '@modules/health/enums/health.status-code.enum';
import type { IAppConfig } from '@configs/app.config';
import { EnumAppStatusCodeError } from '@app/enums/app.status-code.enum';
import { EnumGeocodingStatusCodeError } from '@common/geocoding/enums/geocoding.status-code.enum';
import { EnumPrayerStatusCodeError } from '@common/prayer/enums/prayer.status-code.enum';
import { EnumPushStatusCodeError } from '@common/push/enums/push.status-code.enum';
import { EnumRenderStatusCodeError } from '@common/render/enums/render.status-code.enum';
import { EnumRequestStatusCodeError } from '@common/request/enums/request.status-code.enum';
import { EnumSecretStatusCodeError } from '@common/secret/enums/secret.status-code.enum';
import { EnumTokenStatusCodeError } from '@common/token/enums/token.status-code.enum';

/** Status-code enums by error-envelope `module`; a spec fails when an enum file is missing here. */
export const SwaggerStatusCodeEnums: Record<string, object> = {
    app: EnumAppStatusCodeError,
    request: EnumRequestStatusCodeError,
    secret: EnumSecretStatusCodeError,
    token: EnumTokenStatusCodeError,
    prayer: EnumPrayerStatusCodeError,
    geocoding: EnumGeocodingStatusCodeError,
    push: EnumPushStatusCodeError,
    render: EnumRenderStatusCodeError,
    health: EnumHealthStatusCodeError,
    users: EnumUsersStatusCodeError,
    auth: EnumAuthStatusCodeError,
    locations: EnumLocationsStatusCodeError,
    blocks: EnumBlocksStatusCodeError,
    days: EnumDaysStatusCodeError,
    reminders: EnumRemindersStatusCodeError,
    areas: EnumAreasStatusCodeError,
    tasks: EnumTasksStatusCodeError,
    plans: EnumPlansStatusCodeError,
    sessions: EnumSessionsStatusCodeError,
    today: EnumTodayStatusCodeError,
    weeks: EnumWeeksStatusCodeError,
    reviews: EnumReviewsStatusCodeError,
    habits: EnumHabitsStatusCodeError,
    closes: EnumClosesStatusCodeError,
    insights: EnumInsightsStatusCodeError,
    account: EnumAccountStatusCodeError,
    notes: EnumNotesStatusCodeError,
    dayparts: EnumDaypartsStatusCodeError,
};

const statusCodeTable = (): string =>
    [
        '| module | statusCode | statusCodeKey |',
        '| --- | --- | --- |',
        ...Object.entries(SwaggerStatusCodeEnums).flatMap(([module, codes]) =>
            Object.entries(codes)
                .filter(([, code]) => typeof code === 'number')
                .map(([key, code]) => `| ${module} | ${code} | ${key} |`),
        ),
    ].join('\n');

export function setupSwagger(
    app: INestApplication,
    env: IAppConfig['env'],
): void {
    if (env !== 'development') {
        return;
    }

    const config = new DocumentBuilder()
        .setTitle('tis3a API')
        .setDescription(
            'One API for the tis3a web dashboard and mobile app.\n\n' +
                'Errors use one envelope (`statusCode`, `statusCodeKey`, `module`, `message`). ' +
                'Clients key on `module` + `statusCodeKey`:\n\n' +
                statusCodeTable(),
        )
        .setVersion('1.0.0')
        .addBearerAuth()
        .addCookieAuth('tis3a_at', { type: 'apiKey', in: 'cookie' }, 'tis3a_at')
        .build();
    const document = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup('docs', app, document, {
        jsonDocumentUrl: 'openapi.json',
    });
}
