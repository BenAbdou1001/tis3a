# Release

## 1. Profiles and channels (`apps/mobile/eas.json`)

| Profile       | Distribution                           | Channel       | Who        |
| ------------- | -------------------------------------- | ------------- | ---------- |
| `development` | internal, dev client                   | `development` | developers |
| `preview`     | internal (TestFlight / internal track) | `preview`     | testers    |
| `production`  | stores                                 | `production`  | users      |

## 2. Flow

1. Merge to `prod` (promotion PR by the owner).
2. Tag `mobile-vX.Y.Z` on `prod` → `.github/workflows/mobile-release.yml` runs `eas build --profile production` and `eas submit`.
3. OTA fixes (`eas update --branch production`) only for JS-only changes compatible with the installed runtime version.

Production `eas build`, `eas submit` and `eas update --branch production` always need the owner's yes (the shell guard asks).

## 3. Versions

`version` in `app.config.ts` follows the tag; build numbers auto-increment remotely (`appVersionSource: remote`); the runtime version
policy is `appVersion`, so an OTA never reaches a binary with different native code.

## 4. App identity

Name تسعة, scheme `tis3a`, bundle/package `app.tis3a`, icon/adaptive icon/splash rendered from `docs/brand/logo` (ink background,
paper mark, lapis dot), `userInterfaceStyle: automatic`.

## 5. Before every store release

- Maestro flows green; accessibility pass (VoiceOver, TalkBack, 200 % text).
- Privacy labels and Play data safety match what is collected (email, name, coarse location, usage analytics).
- Permission strings (location, notifications, photos) reviewed in Arabic.
- Release notes in Arabic.

Community depth: skills `eas-app-stores`, `eas-workflows`, `eas-update`, `expo-upgrade`, `expo-dev-client`.
