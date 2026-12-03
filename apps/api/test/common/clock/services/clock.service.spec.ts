import { Test } from '@nestjs/testing';
import { ClockModule } from '@common/clock/clock.module';
import { ClockService } from '@common/clock/services/clock.service';

describe('ClockService', () => {
    it('returns the system time', () => {
        const before = Date.now();
        const now = new ClockService().now().getTime();
        expect(now).toBeGreaterThanOrEqual(before);
        expect(now).toBeLessThanOrEqual(Date.now());
    });

    it('can be pinned to a fixed instant in a test', async () => {
        const fixed = new Date('2026-03-29T01:30:00Z');
        const moduleRef = await Test.createTestingModule({
            imports: [ClockModule],
        })
            .overrideProvider(ClockService)
            .useValue({ now: () => fixed })
            .compile();

        expect(moduleRef.get(ClockService).now()).toBe(fixed);
    });
});
