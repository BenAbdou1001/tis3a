import { Injectable } from '@nestjs/common';
import type { OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import type { IDatabaseConfig } from '@configs/database.config';
import type {
    IDatabaseClient,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';

/** The only holder of the PostgreSQL pool and the Drizzle client. */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
    private readonly pool: Pool;
    readonly client: IDatabaseClient;

    constructor(private readonly configService: ConfigService) {
        const { url } =
            this.configService.getOrThrow<IDatabaseConfig>('database');
        this.pool = new Pool({ connectionString: url });
        this.client = drizzle(this.pool);
    }

    /** Inside `tx` the callback runs in a savepoint, so it commits or rolls back with the outer transaction. */
    async withTransaction<T>(
        callback: (tx: IDatabaseTransactionClient) => Promise<T>,
        tx?: IDatabaseTransactionClient,
    ): Promise<T> {
        return (tx ?? this.client).transaction(callback);
    }

    async onModuleDestroy(): Promise<void> {
        await this.pool.end();
    }
}
