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

/** Local minutes as `HH:MM`; the end of the day (1440) is `24:00`. */
export function clock(minute: number): string {
    const pad = (value: number): string => String(value).padStart(2, '0');

    return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

/** The `YYYY-MM-DD` calendar date of an instant in an IANA zone. Throws `RangeError` on an unknown zone. */
export function localDate(instant: Date, timezone: string): string {
    return localParts(instant, timezone).date;
}

/** Minutes since local midnight (0…1439) of an instant in an IANA zone. Throws `RangeError` on an unknown zone. */
export function localMinute(instant: Date, timezone: string): number {
    return localParts(instant, timezone).minute;
}

/**
 * The instant of a local date (`YYYY-MM-DD`) and minute (0…1440) in an IANA zone. A minute skipped by a daylight-saving
 * jump lands after the jump. Throws `RangeError` on an unknown zone.
 */
export function localInstant(
    date: string,
    minute: number,
    timezone: string,
): Date {
    const target = Date.parse(date) + minute * 60_000;
    let guess = target;
    // Two corrections settle any offset, including one that changes between the guess and the answer.
    for (let i = 0; i < 2; i += 1) {
        const parts = localParts(new Date(guess), timezone);
        guess += target - (Date.parse(parts.date) + parts.minute * 60_000);
    }

    return new Date(guess);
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
