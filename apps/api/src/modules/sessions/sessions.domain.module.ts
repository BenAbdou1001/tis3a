import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { SessionsRepositoryModule } from '@modules/sessions/sessions.repository.module';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [SessionsDomain, SessionsUtil],
    exports: [SessionsDomain, SessionsUtil],
    imports: [
        SessionsRepositoryModule,
        AreasDomainModule,
        TasksDomainModule,
        DaysDomainModule,
        UsersDomainModule,
    ],
})
export class SessionsDomainModule {}
