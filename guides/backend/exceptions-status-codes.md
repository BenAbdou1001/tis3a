# Exceptions and status codes

## 1. Envelope

Every error answers:

```json
{
  "statusCode": 51802,
  "statusCodeKey": "pointsNotNine",
  "module": "plans",
  "message": "Points must total exactly 9",
  "metadata": { "requestId": "…" },
  "errors": []
}
```

`statusCode` is the 5-digit **app** code (not the HTTP status). Clients branch on `module` + `statusCodeKey`, never on `message`, and
translate it from their catalogue (`errors.plans.pointsNotNine`).

## 2. An exception

```ts
// exceptions/plans.points-not-nine.exception.ts
/**
 * Raised when a plan or rebalance does not total exactly 9 points.
 * @public
 */
export class PlansPointsNotNineException extends AppBaseException {
  readonly module = 'plans'
  readonly statusCode = EnumPlansStatusCodeError.pointsNotNine
  readonly statusCodeKey = EnumPlansStatusCodeError[this.statusCode]
  readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY

  constructor() {
    super('Points must total exactly 9')
  }
}
```

Rules (**checked**): one class per file, `extends AppBaseException`, `module` equals the folder's module, the status code is an enum
member (never a literal), `statusCodeKey` is the enum reverse lookup. Only domains throw feature exceptions; Nest's HTTP exceptions are
never thrown by feature code. Unknown errors become `app.unknown` (500), logged with the request id, never sent.

## 3. HTTP status choice

| Situation                                                                       | HTTP                       |
| ------------------------------------------------------------------------------- | -------------------------- |
| invalid input shape                                                             | 422 (`request.validation`) |
| a product rule refuses the input (`pointsNotNine`, `overlap`, `inFuture`)       | 422                        |
| not signed in / bad token                                                       | 401                        |
| CSRF or permission                                                              | 403                        |
| not found **or belongs to another user**                                        | 404                        |
| already exists / conflicting state (`alreadyExists`, `timerRunning`, `locked`)  | 409                        |
| rate limited                                                                    | 429                        |
| an upstream we depend on is down (`googleUnavailable`, `geocoding.unavailable`) | 503                        |

## 4. Allocation (one 100-block per module, never reused)

| Block | Owner           | Keys                                                                                                                                                |
| ----- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 50000 | `app`           | `unknown`, `unauthorized`, `http`, `forbidden`, `tooManyRequests`                                                                                   |
| 50100 | `request`       | `validation`                                                                                                                                        |
| 50200 | `secret`        | `tampered`                                                                                                                                          |
| 50300 | `token` kit     | `invalid`, `googleUnavailable`                                                                                                                      |
| 50400 | `prayer` kit    | `locationMissing`, `calculationFailed`, `dateInvalid`                                                                                               |
| 50500 | `geocoding` kit | `unavailable`, `rateLimited`                                                                                                                        |
| 50600 | `push` kit      | `misconfigured`                                                                                                                                     |
| 50700 | `render` kit    | `failed`                                                                                                                                            |
| 50800 | `health`        | `notReady`                                                                                                                                          |
| 51000 | `users`         | `notFound`, `emailTaken`, `googleEmailUnverified`, `settingsIncomplete`, `emailUnverified`, `avatarInvalid`                                         |
| 51100 | `auth`          | `invalidCredentials`, `refreshInvalid`, `refreshReused`, `googleStateMismatch`, `tokenInvalid`, `useGoogle`, `tooManyAttempts`, `passwordIncorrect` |
| 51200 | `locations`     | `notFound`                                                                                                                                          |
| 51300 | `blocks`        | `invalidLayout`                                                                                                                                     |
| 51400 | `days`          | `rangeTooLong`                                                                                                                                      |
| 51500 | `reminders`     | `subscriptionInvalid`                                                                                                                               |
| 51600 | `areas`         | `notFound`, `nameTaken`, `hasOpenTasks`                                                                                                             |
| 51700 | `tasks`         | `notFound`, `areaMismatch`                                                                                                                          |
| 51800 | `plans`         | `notFound`, `alreadyExists`, `pointsNotNine`, `goalTooShort`, `weekOver`, `weekInvalid`, `rebalanceUnchanged`                                       |
| 51900 | `sessions`      | `notFound`, `overlap`, `inFuture`, `outOfWindow`, `timerRunning`, `noTimer`, `actionTokenInvalid`                                                   |
| 52000 | `today`         | —                                                                                                                                                   |
| 52100 | `weeks`         | —                                                                                                                                                   |
| 52200 | `reviews`       | `alreadyCompleted`, `carryInvalid`                                                                                                                  |
| 52300 | `habits`        | `notFound`, `alreadyChecked`, `notToday`                                                                                                            |
| 52400 | `closes`        | `notFound`, `alreadyClosed`, `locked`, `tooEarly`                                                                                                   |
| 52500 | `insights`      | `rangeTooLong`                                                                                                                                      |
| 52600 | `account`       | `confirmationMismatch`                                                                                                                              |

The generator assigns the next free block in creation order; create modules in the order of [module-map](module-map.md) so the table holds.

Related: [architecture](architecture.md), [api-endpoints](api-endpoints.md).
