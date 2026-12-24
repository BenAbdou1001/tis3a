import { Module } from '@nestjs/common';
import { DaypartsRepository } from '@modules/dayparts/repositories/dayparts.repository';

@Module({
    controllers: [],
    providers: [DaypartsRepository],
    exports: [DaypartsRepository],
    imports: [],
})
export class DaypartsRepositoryModule {}
