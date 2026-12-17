import { Module } from '@nestjs/common';
import { PlansRepository } from '@modules/plans/repositories/plans.repository';

@Module({
    controllers: [],
    providers: [PlansRepository],
    exports: [PlansRepository],
    imports: [],
})
export class PlansRepositoryModule {}
