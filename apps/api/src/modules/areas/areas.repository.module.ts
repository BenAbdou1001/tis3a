import { Module } from '@nestjs/common';
import { AreasRepository } from '@modules/areas/repositories/areas.repository';

@Module({
    controllers: [],
    providers: [AreasRepository],
    exports: [AreasRepository],
    imports: [],
})
export class AreasRepositoryModule {}
