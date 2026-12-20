// A6.3 FR-03: /v1/today at 50 RPS for 2 minutes, served from the cache and then rebuilt, against 200 seeded users.
// Run: k6 run -e BASE_URL=https://<staging-api> apps/api/perf/today.k6.js
// setup() signs up USERS fresh users through the public API, paced under the 30/min per IP auth limit (about 7 min
// for 200), and gives each a location, an area, a plan for this week and a habit. Each run adds USERS users.
// Access tokens live 15 min (JWT_ACCESS_TTL): seeding plus the 4 min of load fits.
import { check, fail, sleep } from 'k6';
import http from 'k6/http';

const BASE = __ENV.BASE_URL || 'http://localhost:4000';
const USERS = Number(__ENV.USERS || 200);
const RPS = 50;
const AUTH_PACE_SECONDS = 2.1; // 60 / 30 per minute, with margin

export const options = {
    setupTimeout: `${Math.ceil(USERS * AUTH_PACE_SECONDS + 120)}s`,
    scenarios: {
        cached: {
            executor: 'constant-arrival-rate',
            exec: 'cached',
            rate: RPS,
            timeUnit: '1s',
            duration: '2m',
            preAllocatedVUs: 50,
            maxVUs: 200,
        },
        uncached: {
            executor: 'constant-arrival-rate',
            exec: 'uncached',
            rate: RPS,
            timeUnit: '1s',
            duration: '2m',
            startTime: '2m',
            preAllocatedVUs: 50,
            maxVUs: 200,
        },
    },
    thresholds: {
        'http_req_duration{name:today,cache:hit}': ['p(95)<200'],
        'http_req_duration{name:today,cache:miss}': ['p(95)<800'],
        'checks{name:today}': ['rate>0.99'],
    },
};

const json = auth => ({
    headers: {
        'Content-Type': 'application/json',
        ...(auth ? { Authorization: auth } : {}),
    },
});

// Monday of this week in Algiers (UTC+1, no DST), matching weekStartDow 0.
const thisMonday = () => {
    const local = new Date(Date.now() + 3600_000);
    local.setUTCDate(local.getUTCDate() - ((local.getUTCDay() + 6) % 7));
    return local.toISOString().slice(0, 10);
};

const seedUser = (i, weekStart) => {
    const registered = http.post(
        `${BASE}/v1/auth/register`,
        JSON.stringify({
            email: `perf-${Date.now()}-${i}@example.com`,
            password: 'correct-horse-battery',
            displayName: `Perf ${i}`,
            client: 'mobile',
        }),
        json(),
    );
    if (registered.status !== 201) {
        fail(`register ${i}: ${registered.status} ${registered.body}`);
    }
    const auth = `Bearer ${registered.json('data.tokens.accessToken')}`;
    const put = (path, body) =>
        http.put(`${BASE}${path}`, JSON.stringify(body), json(auth));
    const post = (path, body) =>
        http.post(`${BASE}${path}`, JSON.stringify(body), json(auth));

    put('/v1/me/settings', {
        location: {
            lat: 36.7,
            lng: 3.0,
            timezone: 'Africa/Algiers',
            city: 'Algiers',
            countryCode: 'DZ',
        },
        weekStartDow: 0,
    });
    const areaId = post('/v1/areas/create', { name: 'Work' }).json('data.id');
    post('/v1/tasks/create', { title: 'Open task', areaId, thisWeek: true });
    post('/v1/plans/create', {
        weekStart,
        goalText: 'Ship the first version',
        goalTaskIds: [],
        newGoalTasks: ['The goal task'],
        points: [{ areaId, points: 9 }],
        newAreas: [],
        scheduleMode: 'arrange',
    });
    post('/v1/habits/create', {
        name: 'Quran',
        block: 'before_asr',
        minutes: 60,
    });

    return auth;
};

export function setup() {
    const weekStart = thisMonday();
    const auths = [];
    for (let i = 0; i < USERS; i += 1) {
        auths.push(seedUser(i, weekStart));
        sleep(AUTH_PACE_SECONDS);
    }
    return { auths };
}

const today = (auth, cache) => {
    const response = http.get(`${BASE}/v1/today`, {
        headers: { Authorization: auth },
        tags: { name: 'today', cache },
    });
    check(response, { 'today 200': r => r.status === 200 }, { name: 'today' });
};

const pick = auths => auths[Math.floor(Math.random() * auths.length)];

// 50 RPS over 200 users: each user reads about every 4 s, inside the 30 s snapshot cache.
export function cached({ auths }) {
    today(pick(auths), 'hit');
}

// Any write clears the user's cache (AppUserWriteInterceptor): the next read rebuilds the snapshot.
export function uncached({ auths }) {
    const auth = pick(auths);
    http.put(
        `${BASE}/v1/me/settings`,
        JSON.stringify({ theme: 'system' }),
        json(auth),
    );
    today(auth, 'miss');
}
