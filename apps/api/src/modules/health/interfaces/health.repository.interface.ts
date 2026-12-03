export interface IHealthRepository {
    /** Resolves when PostgreSQL answers `SELECT 1` within the timeout; rejects otherwise. */
    ping(): Promise<void>;
}
