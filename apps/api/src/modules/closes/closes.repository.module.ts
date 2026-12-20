import { Module } from '@nestjs/common';
import { ClosesRepository } from '@modules/closes/repositories/closes.repository';

@Module({
    controllers: [],
    providers: [ClosesRepository],
    exports: [ClosesRepository],
    imports: [],
})
export class ClosesRepositoryModule {}
