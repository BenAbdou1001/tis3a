import { Module } from '@nestjs/common';
import { HabitsRepository } from '@modules/habits/repositories/habits.repository';

@Module({
    controllers: [],
    providers: [HabitsRepository],
    exports: [HabitsRepository],
    imports: [],
})
export class HabitsRepositoryModule {}
