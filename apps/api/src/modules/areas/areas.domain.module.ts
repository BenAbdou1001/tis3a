import { Module } from '@nestjs/common';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { AreasRepositoryModule } from '@modules/areas/areas.repository.module';
import { AreasUtil } from '@modules/areas/utils/areas.util';

@Module({
    controllers: [],
    providers: [AreasDomain, AreasUtil],
    exports: [AreasDomain, AreasUtil],
    imports: [AreasRepositoryModule],
})
export class AreasDomainModule {}
