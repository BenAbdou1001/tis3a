import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';

interface ICacheEntry {
    value: unknown;
    expiresAt: number;
}

/** At most once a minute, a write first drops every expired entry. */
const SweepEveryMs = 60_000;

/**
 * Per-user values kept in process memory for a few seconds. Every write of a user clears them
 * (`AppUserWriteInterceptor`), so a reader only has to pick a TTL.
 * shortcut: one process only, another API instance keeps its copy until the TTL; move to a shared store when the API
 * runs on more than one instance. The generation counters (one number per user who wrote) are never dropped.
 */
@Injectable()
export class CacheService {
    private readonly users = new Map<string, Map<string, ICacheEntry>>();
    /** Bumped by every clear, so a value read before a write is never stored after it. */
    private readonly generations = new Map<string, number>();
    private lastSweep = 0;
    /** Loads shared inside one `readScope`, keyed by what they load. */
    private readonly scope = new AsyncLocalStorage<
        Map<string, Promise<unknown>>
    >();

    constructor(private readonly clockService: ClockService) {}

    private sweep(now: number): void {
        for (const [userId, entries] of this.users) {
            for (const [key, entry] of entries) {
                if (entry.expiresAt <= now) {
                    entries.delete(key);
                }
            }
            if (entries.size === 0) {
                this.users.delete(userId);
            }
        }
    }

    get<T>(userId: string, key: string): T | undefined {
        const entry = this.users.get(userId)?.get(key);
        if (!entry) {
            return undefined;
        }
        if (entry.expiresAt <= this.clockService.now().getTime()) {
            this.users.get(userId)?.delete(key);

            return undefined;
        }

        return entry.value as T;
    }

    /** Read before loading a value; pass it to `set`. */
    generation(userId: string): number {
        return this.generations.get(userId) ?? 0;
    }

    /** Stores the value unless the user was cleared since `generation` was read (a write raced the load). */
    set(
        userId: string,
        key: string,
        value: unknown,
        ttlSeconds: number,
        generation: number,
    ): void {
        if (generation !== this.generation(userId)) {
            return;
        }
        const now = this.clockService.now().getTime();
        if (now - this.lastSweep >= SweepEveryMs) {
            this.lastSweep = now;
            this.sweep(now);
        }
        const entries = this.users.get(userId) ?? new Map();
        entries.set(key, { value, expiresAt: now + ttlSeconds * 1000 });
        this.users.set(userId, entries);
    }

    /** Drops every value of the user. */
    clearUser(userId: string): void {
        this.users.delete(userId);
        this.generations.set(userId, this.generation(userId) + 1);
    }

    /**
     * Runs a read-only build in which `once` loads each key a single time, however many domains ask for it.
     * Never wrap a write: a value loaded before the write would be returned after it.
     */
    readScope<T>(build: () => Promise<T>): Promise<T> {
        return this.scope.run(new Map(), build);
    }

    /** Inside `readScope`, the first load of a key is shared; outside it, loads every time. */
    once<T>(key: string, load: () => Promise<T>): Promise<T> {
        const loads = this.scope.getStore();
        if (!loads) {
            return load();
        }
        const shared = loads.get(key) ?? load();
        loads.set(key, shared);

        return shared as Promise<T>;
    }
}
