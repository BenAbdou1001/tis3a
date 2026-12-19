import { Module } from '@nestjs/common';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { HabitsRepositoryModule } from '@modules/habits/habits.repository.module';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [HabitsDomain, HabitsUtil],
    exports: [HabitsDomain, HabitsUtil],
    imports: [HabitsRepositoryModule, DaysDomainModule, UsersDomainModule],
})
export class HabitsDomainModule {}
