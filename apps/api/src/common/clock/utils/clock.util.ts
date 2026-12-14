function localParts(instant: Date, timezone: string) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).formatToParts(instant);
    const part = (type: string): string =>
        parts.find(p => p.type === type)?.value ?? '';
    return {
        date: `${part('year')}-${part('month')}-${part('day')}`,
        minute: Number(part('hour')) * 60 + Number(part('minute')),
    };
}

/** The `YYYY-MM-DD` calendar date of an instant in an IANA zone. Throws `RangeError` on an unknown zone. */
export function localDate(instant: Date, timezone: string): string {
    return localParts(instant, timezone).date;
}

/** Minutes since local midnight (0…1439) of an instant in an IANA zone. Throws `RangeError` on an unknown zone. */
export function localMinute(instant: Date, timezone: string): number {
    return localParts(instant, timezone).minute;
}

/** Whether a string names an IANA zone this runtime knows. */
export function isTimezone(value: string): boolean {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: value });
        return true;
    } catch {
        return false;
    }
}
