import { Module } from '@nestjs/common';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { HabitsHttpService } from '@modules/habits/services/habits.http.service';

@Module({
    controllers: [],
    providers: [HabitsHttpService],
    exports: [HabitsHttpService],
    imports: [HabitsDomainModule],
})
export class HabitsHttpModule {}
