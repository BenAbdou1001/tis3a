# Git and commits

- Branches: `develop` (default, integration), `staging`, `prod`. All three are protected; nobody pushes to them directly.
- Work branch: `feat/<ID>-<slug>` (e.g. `feat/A2.3-weekly-plan`); `fix/<ID>-<slug>` for a bug issue; `chore/<slug>` for
  repo maintenance.
- One issue = one branch = one PR to `develop`, body starting with `Refs #<n>` (template: `.github/pull_request_template.md`).
- Commits follow Conventional Commits: `<type>(<scope>): <description>`, types `build chore ci docs feat fix hotfix perf
refactor revert style test`, scope = app or module (`feat(api-plans): ...`). Subject ≤ 100 characters.
- No `Co-Authored-By`, "Generated with" or other attribution lines (rejected by `.githooks/commit-msg`).
- Never `--no-verify`, never force-push a shared branch, never rewrite published history.
- AI sessions never commit, push, open or merge PRs unless the owner asks in that session. The author squash-merges
  after review; `develop` → `staging` → `prod` are promotion PRs by the owner.
- Mobile releases are tags `mobile-vX.Y.Z` on `prod` (see [release](../mobile/release.md)).
