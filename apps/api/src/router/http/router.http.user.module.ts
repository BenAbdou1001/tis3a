import { Module } from '@nestjs/common';
import { AuthUserController } from '@modules/auth/controllers/auth.user.controller';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import { DaypartsUserController } from '@modules/dayparts/controllers/dayparts.user.controller';
import { DaypartsHttpModule } from '@modules/dayparts/dayparts.http.module';
import { NotesUserController } from '@modules/notes/controllers/notes.user.controller';
import { NotesHttpModule } from '@modules/notes/notes.http.module';
import { AccountUserController } from '@modules/account/controllers/account.user.controller';
import { AccountHttpModule } from '@modules/account/account.http.module';
import { InsightsUserController } from '@modules/insights/controllers/insights.user.controller';
import { InsightsHttpModule } from '@modules/insights/insights.http.module';
import { ClosesUserController } from '@modules/closes/controllers/closes.user.controller';
import { ClosesHttpModule } from '@modules/closes/closes.http.module';
import { HabitsUserController } from '@modules/habits/controllers/habits.user.controller';
import { HabitsHttpModule } from '@modules/habits/habits.http.module';
import { ReviewsUserController } from '@modules/reviews/controllers/reviews.user.controller';
import { ReviewsHttpModule } from '@modules/reviews/reviews.http.module';
import { WeeksUserController } from '@modules/weeks/controllers/weeks.user.controller';
import { WeeksHttpModule } from '@modules/weeks/weeks.http.module';
import { TodayUserController } from '@modules/today/controllers/today.user.controller';
import { TodayHttpModule } from '@modules/today/today.http.module';
import { SessionsUserController } from '@modules/sessions/controllers/sessions.user.controller';
import { SessionsHttpModule } from '@modules/sessions/sessions.http.module';
import { PlansUserController } from '@modules/plans/controllers/plans.user.controller';
import { PlansHttpModule } from '@modules/plans/plans.http.module';
import { TasksUserController } from '@modules/tasks/controllers/tasks.user.controller';
import { TasksHttpModule } from '@modules/tasks/tasks.http.module';
import { AreasUserController } from '@modules/areas/controllers/areas.user.controller';
import { AreasHttpModule } from '@modules/areas/areas.http.module';
import { RemindersUserController } from '@modules/reminders/controllers/reminders.user.controller';
import { RemindersHttpModule } from '@modules/reminders/reminders.http.module';
import { DaysUserController } from '@modules/days/controllers/days.user.controller';
import { DaysHttpModule } from '@modules/days/days.http.module';
import { BlocksUserController } from '@modules/blocks/controllers/blocks.user.controller';
import { BlocksHttpModule } from '@modules/blocks/blocks.http.module';
import { LocationsUserController } from '@modules/locations/controllers/locations.user.controller';
import { LocationsHttpModule } from '@modules/locations/locations.http.module';
import { UsersUserController } from '@modules/users/controllers/users.user.controller';
import { UsersHttpModule } from '@modules/users/users.http.module';

/** Scope `user`: a signed-in user (access token) is required; add @AppPermission for more. */
@Module({
    controllers: [
        UsersUserController,
        LocationsUserController,
        BlocksUserController,
        DaysUserController,
        RemindersUserController,
        AreasUserController,
        TasksUserController,
        PlansUserController,
        SessionsUserController,
        TodayUserController,
        WeeksUserController,
        ReviewsUserController,
        HabitsUserController,
        ClosesUserController,
        InsightsUserController,
        AccountUserController,
        NotesUserController,
        DaypartsUserController,
        AuthUserController,
    ],
    imports: [
        UsersHttpModule,
        LocationsHttpModule,
        BlocksHttpModule,
        DaysHttpModule,
        RemindersHttpModule,
        AreasHttpModule,
        TasksHttpModule,
        PlansHttpModule,
        SessionsHttpModule,
        TodayHttpModule,
        WeeksHttpModule,
        ReviewsHttpModule,
        HabitsHttpModule,
        ClosesHttpModule,
        InsightsHttpModule,
        AccountHttpModule,
        NotesHttpModule,
        DaypartsHttpModule,
        AuthHttpModule,
    ],
    providers: [],
    exports: [],
})
export class RouterHttpUserModule {}
