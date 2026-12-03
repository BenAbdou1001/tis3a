import { Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import { HealthReadyTimeoutMs } from '@modules/health/constants/health.constant';
import type { IHealthRepository } from '@modules/health/interfaces/health.repository.interface';

@Injectable()
export class HealthRepository implements IHealthRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async ping(): Promise<void> {
        let timer: NodeJS.Timeout | undefined;
        const timeout = new Promise<never>((_, reject) => {
            timer = setTimeout(
                () => reject(new Error('database ping timed out')),
                HealthReadyTimeoutMs,
            );
        });
        try {
            await Promise.race([
                this.databaseService.client.execute(sql`SELECT 1`),
                timeout,
            ]);
        } finally {
            clearTimeout(timer);
        }
    }
}
