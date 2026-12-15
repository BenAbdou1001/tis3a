#!/usr/bin/env python3
"""Render tis3a issues: validate dependencies, schedule per track, write issues/**.md and issues/README.md."""
import math, os, re, runpy, shutil, sys
from collections import defaultdict

here = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]
data = {}
for f in ['issues_api.py', 'issues_web.py', 'issues_mobile.py']:
    data.update(runpy.run_path(os.path.join(here, f)))
issues = data['C'] + data['A'] + data['W'] + data['M']
DET = {}
for f in ['detail_api.py', 'detail_web.py', 'detail_mobile.py']:
    DET.update(runpy.run_path(os.path.join(here, f))['D'])

HAND = {'W0.6', 'W1.1'}  # edited by hand after the first render: their .md files are kept as they are

# ── merges: small issues folded into a neighbour of the same track (owner decision, 2026-12-15) ──
# The first id survives and takes the new title; the others disappear and every reference to them points to the survivor.
MERGES = [
    (['A1.11', 'A1.12'], 'Reminder settings and push kit'),
    (['A2.7', 'A2.8'], 'Today aggregate and focus recommendation'),
    (['A2.9', 'A5.5'], 'Reminder actions on the timer and mute for today'),
    (['A3.3', 'A3.4'], 'Wrap-up: recap and complete the week'),
    (['A4.1', 'A4.2'], 'Habits: create, edit, archive and check-off'),
    (['A4.3', 'A4.4', 'A4.5'], 'Habits: streaks, slipping, Today and habit-time focus'),
    (['A5.3', 'A5.4'], 'Insights: figures and observations'),
    (['A6.1', 'A6.2'], 'Account data: export and deletion'),
    (['A6.3', 'A6.4'], 'API hardening: rate limits and /today under load'),
    (['W1.5', 'W1.6'], 'Settings page: Your day, location, method, week start, weekly target'),
    (['W1.7', 'W1.8'], 'Prayer reminders and the in-app banner'),
    (['W2.1', 'W2.2'], 'Area editor, quick add and task editor'),
    (['W2.7', 'W2.9'], 'Header timer, finish question and notification actions'),
    (['W3.1', 'W3.3'], 'Week page and rebalance drawer'),
    (['W4.1', 'W4.3'], 'Habits: editor, Today strip, agenda slices and focus time'),
    (['W5.1', 'W5.2'], 'Daily Close, evening review and share dialog'),
    (['W5.3', 'W5.4'], 'Insights page and observations'),
    (['W6.2', 'W6.3'], 'Web audit: accessibility and performance'),
]
into = {a: g[0] for g, _ in MERGES for a in g[1:]}
uniq = lambda xs: list(dict.fromkeys(xs))
remap = lambda v: (re.sub(r'\b[ACWM]\d+\.\d+\b', lambda m: into.get(m.group(0), m.group(0)), v) if isinstance(v, str)
                   else [remap(x) for x in v] if isinstance(v, list) else v)
src = {i['id']: i for i in issues}
for g, title in MERGES:
    parts, dets = [src[n] for n in g], [DET[n] for n in g]
    s, d = parts[0], dets[0]
    s['title'] = title
    s['prio'] = min(p['prio'] for p in parts)
    s['est'] = sum(p['est'] for p in parts)
    s['prd'] = ', '.join(uniq(x.strip() for p in parts for x in p['prd'].split(',')))
    s['deps'] = uniq(x for p in parts for x in p['deps'] if x not in g)
    refs = [x for p in parts for x in p['scope'] if x.startswith('UI reference')]
    paths = uniq(x for r in refs for x in re.findall(r'`(docs/prototype/[^`]+)`', r))
    s['scope'] = ([f"UI reference: {', '.join(f'`{x}`' for x in paths)} (layout and states); colours and type from the tis3a brand."] if paths else []) + \
                 [x for p in parts for x in p['scope'] if not x.startswith('UI reference')]
    s['out'] = uniq(x for p in parts for x in p['out'] if not any(m in x for m in g))
    s['ac'] = [x for p in parts for x in p['ac']]
    for k in ('ctx', 'cur', 'exp', 'obj'):
        d[k] = ' '.join(uniq(x[k] for x in dets))
    for k in ('ins', 'ac', 'tr', 'notes', 'tests'):
        d[k] = uniq(y for x in dets for y in x[k])
    d['rel'] = uniq(y for x in dets for y in x['rel'] if y not in g)
issues = [i for i in issues if i['id'] not in into]
def unself(v, n):  # "(A2.8)" inside the issue A2.8 was merged into reads as a reference to itself: drop it
    if isinstance(v, list): return [unself(x, n) for x in v]
    if not isinstance(v, str): return v
    return re.sub(rf', {re.escape(n)}\)', ')', re.sub(rf' ?\({re.escape(n)}\)', '', v))
for i in issues:
    for k, v in i.items():
        if k not in ('id', 'title'): i[k] = unself(remap(v), i['id'])
    i['deps'] = uniq(x for x in i['deps'] if x != i['id'])
for n in list(DET):
    if n in into: del DET[n]; continue
    DET[n] = {k: unself(remap(v), n) for k, v in DET[n].items()}
    DET[n]['rel'] = uniq(x for x in DET[n]['rel'] if x != n)

by = {i['id']: i for i in issues}
assert len(by) == len(issues), 'duplicate ids'

# ── validate ──
for i in issues:
    for d in i['deps']:
        assert d in by, f"{i['id']} depends on unknown {d}"
blocks = defaultdict(list)
for i in issues:
    for d in i['deps']:
        blocks[d].append(i['id'])

key = lambda s: (s[0], *[int(x) for x in s[1:].split('.')])
order, state = [], {}
def visit(n, path=()):
    if state.get(n) == 'done': return
    assert state.get(n) != 'open', f"cycle: {' -> '.join(path + (n,))}"
    state[n] = 'open'
    for d in sorted(by[n]['deps'], key=key): visit(d, path + (n,))
    state[n] = 'done'; order.append(n)
phase = lambda s: int(s[1:].split('.')[0])
for n in sorted(by, key=lambda s: (phase(s), key(s))): visit(n)

# ── schedule: one person per track, list scheduling in dependency order, ties by phase then id ──
TRACKS = {'C': 'Cross-app / DevOps', 'A': 'Backend (apps/api)', 'W': 'Web (apps/web)', 'M': 'Mobile (apps/mobile)'}
free = defaultdict(float)
start, end = {}, {}
pending = set(by)
while pending:
    ready = [n for n in pending if all(d in end for d in by[n]['deps'])]
    # pick, per track, the ready issue that can start earliest (phase, id as tie-break)
    def earliest(n):
        return max([free[n[0]]] + [end[d] for d in by[n]['deps']])
    n = min(ready, key=lambda n: (earliest(n), phase(n), key(n)))
    start[n] = earliest(n); end[n] = start[n] + by[n]['est']; free[n[0]] = end[n]
    pending.remove(n)

week = lambda days: int(days // 5) + 1          # day 0 = Monday of week 1
wk_s = {n: week(start[n]) for n in by}
wk_e = {n: max(wk_s[n], week(max(end[n] - 0.01, start[n]))) for n in by}
total_weeks = max(wk_e.values())

# critical path: walk back from the issue that ends last through the dependency that ends last
last = max(by, key=lambda n: end[n]); crit = [last]
while True:
    deps = by[crit[-1]]['deps']
    if not deps: break
    d = max(deps, key=lambda d: end[d])
    crit.append(d)
crit.reverse()

PHASES = {0: 'Phase 0 — Platform', 1: 'Phase 1 — Foundation and access (E1, E2, E14)', 2: 'Phase 2 — Plan and act (E3–E6)',
          3: 'Phase 3 — Review (E7, E10)', 4: 'Phase 4 — Habits (E8)', 5: 'Phase 5 — Close and insights (E9, E11)',
          6: 'Phase 6 — Hardening (E12, E13, NFRs)'}
DIR = {'C': 'cross', 'A': 'api', 'W': 'web', 'M': 'mobile'}
def slug(t):
    s = re.sub(r'[^a-z0-9]+', '-', re.sub(r'`[^`]*`', '', t.lower()).replace('"', '')).strip('-')
    return s if len(s) <= 60 else s[:60].rsplit('-', 1)[0]
path_of = lambda n: f"{DIR[n[0]]}/{n}-{slug(by[n]['title'])}.md"
link = lambda n, base='': f"[{n}]({base}{path_of(n)})"
fmt_days = lambda d: f"{d:g} d"

import glob
old_path = {n: os.path.relpath(glob.glob(os.path.join(out, DIR[n[0]], f'{n}-*.md'))[0], out) for n in HAND}
kept = {n: open(os.path.join(out, old_path[n])).read() for n in HAND}
for n in HAND:  # a hand file renamed by a title change: point the kept files at its new name
    for m in HAND: kept[m] = kept[m].replace(old_path[n].split('/')[-1], path_of(n).split('/')[-1])
# only the generated folders are replaced; the plan source in out/.plan stays
for d in DIR.values():
    shutil.rmtree(os.path.join(out, d), ignore_errors=True)
    os.makedirs(os.path.join(out, d))

missing = sorted(set(by) - set(DET) - HAND, key=key)
assert not missing, f'no template detail for {missing}'

GUIDES = {
    'C': [('principles', 'general/principles.md'), ('quality-gates', 'general/quality-gates.md'), ('contracts', 'contracts.md')],
    'A': [('backend architecture', 'backend/architecture.md'), ('repository-pattern', 'backend/repository-pattern.md'),
          ('exceptions-status-codes', 'backend/exceptions-status-codes.md'), ('api-endpoints', 'backend/api-endpoints.md'),
          ('data-model', 'backend/data-model.md'), ('backend testing', 'backend/testing.md')],
    'W': [('frontend architecture', 'frontend/architecture.md'), ('data-layer', 'frontend/data-layer.md'), ('react', 'frontend/react.md'),
          ('ui-brand', 'frontend/ui-brand.md'), ('i18n-rtl', 'frontend/i18n-rtl.md'), ('frontend testing', 'frontend/testing.md')],
    'M': [('mobile architecture', 'mobile/architecture.md'), ('react-native', 'mobile/react-native.md'), ('mobile ui', 'mobile/ui.md'),
          ('mobile data-layer', 'mobile/data-layer.md'), ('ui-brand', 'frontend/ui-brand.md'), ('mobile testing', 'mobile/testing.md')],
}
COMMON_TR = {
    'C': ['`pnpm check` passes; no protected file is changed without the owner (guides/general/quality-gates.md).'],
    'A': ['Follow the module shape and layering (controller → HTTP service → domain → repository); `pnpm --filter @tis3a/api check:arch` passes.',
          'Every repository call on user data is filtered by the signed-in user id (NFR-09).',
          'Errors are typed exceptions with status codes from the module block; inputs validated with Zod at the edge.',
          'Wire types change in `packages/contracts` together with every consumer.'],
    'W': ['Built inside its feature (generator); routes stay thin; `pnpm --filter @tis3a/web check:arch` passes.',
          'Server data only through the feature `api/` files and the single API client.',
          'Layout and states follow the prototype; colours, type and graphics follow the tis3a brand tokens only; RTL logical classes; copy from `ar.ts`.',
          'Accessible: labelled controls, visible focus, 44 px targets, works from 320 px in light and dark.'],
    'M': ['Built inside its feature (generator); screens stay thin; `pnpm --filter @tis3a/mobile check:arch` passes.',
          'Server data only through the feature `api/` files and the single API client; tokens only in SecureStore.',
          'Layout and states follow the prototype adapted to the phone; brand tokens only; forced RTL; copy from `ar.ts`.',
          'Accessible: labels and roles, 44 pt targets, Dynamic Type up to 200 %, light and dark.'],
}
COMMON_TESTS = {
    'C': ['Regression: `pnpm check` passes'],
    'A': ['Unit tests (Vitest) of the domain, utils and HTTP service mapping', 'Integration tests against PostgreSQL for stored data, including a second-user isolation test', 'Regression: `pnpm check` passes'],
    'W': ['Component tests (Vitest + RTL + MSW) of every state and interaction', 'Manual verification against the prototype screen in RTL, light/dark, 320 px and desktop', 'Regression: `pnpm check` passes'],
    'M': ['Component tests (jest-expo + RNTL + msw) of every state and interaction', 'Manual verification on iOS and Android against the prototype screen, light/dark', 'Regression: `pnpm check` passes'],
}
GENERIC_AC = {
    'C': ['Existing functionality remains unaffected (`pnpm check` passes).'],
    'A': ['Invalid inputs are refused with the documented status code and error key.', "Another user's data is never returned or changed.", 'Existing functionality remains unaffected (`pnpm check` passes).'],
    'W': ['Pending, error (catalogue message + retry) and empty states render as specified.', 'Existing functionality remains unaffected (`pnpm check` passes).'],
    'M': ['Pending, error (catalogue message + retry) and empty states render as specified.', 'Existing functionality remains unaffected (`pnpm check` passes).'],
}

def issue_lines(n, i, d, rel):
    t = n[0]
    scope = [s for s in i['scope'] if not s.startswith('UI reference')]
    uiref = next((s for s in i['scope'] if s.startswith('UI reference')), None)
    design = re.findall(r'`(docs/prototype/[^`]+)`', uiref or '')
    deps = sorted(i['deps'], key=key)
    cross = [x for x in deps if x[0] != t]
    same = [x for x in deps if x[0] == t]
    weeks = f"week {wk_s[n]}" + (f"–{wk_e[n]}" if wk_e[n] != wk_s[n] else '')
    L = [f"# [{d['type']}] {n} — {i['title']}", '',
         f"> {TRACKS[t]} · Phase {phase(n)} · {i['prio']} · Estimate {fmt_days(i['est'])} · Planned {weeks}", '',
         '## Context', '', d['ctx'], '',
         '## Problem Statement', '', '**Current behavior:**', d['cur'], '', '**Expected behavior:**', d['exp'], '',
         '## Objective', '', d['obj'], '',
         '## Scope', '', '### In Scope', *[f"- [ ] {x}" for x in d['ins']], '',
         '### Out of Scope', *([f"- {x}" for x in i['out']] or ['- Anything not listed in In Scope; follow-ups get their own issue.']), '',
         '## Requirements', '', '### Functional Requirements',
         *[f"- **FR-{k:02d}:** {x}" for k, x in enumerate(scope, 1)], '',
         '### Technical Requirements',
         *[f"- **TR-{k:02d}:** {x}" for k, x in enumerate(COMMON_TR[t] + d['tr'], 1)], '',
         '## Acceptance Criteria', '',
         *[f"- [ ] {x}" for x in d['ac'] + GENERIC_AC[t]], '',
         '## Implementation Notes', '',
         *([f"- UI reference: {', '.join(f'`{x}`' for x in design)} (layout and states); look from `docs/brand`."] if design else []),
         *[f"- {x}" for x in d['notes']],
         f"- Rules: guides/general/domain-rules.md and the {dict(C='general', A='backend', W='frontend', M='mobile')[t]} guides listed under References.", '',
         '## Testing Strategy', '',
         *[f"- [ ] {x}" for x in d['tests'] + COMMON_TESTS[t]], '',
         '## Dependencies', '',
         '- Depends on: ' + (', '.join(link(x, rel) for x in cross) or 'none'),
         '- Blocked by: ' + (', '.join(link(x, rel) for x in same) or 'none'),
         '- Blocks: ' + (', '.join(link(x, rel) for x in sorted(blocks[n], key=key)) or 'none'),
         '- Related to: ' + (', '.join(link(x, rel) for x in d['rel'] if x in by) or 'none'), '',
         '## References', '',
         '- Design: ' + (', '.join(f"[{x.split('/', 2)[-1]}]({rel}../{x.split(' ')[0]})" for x in design) if design else 'n/a'),
         '- Documentation: ' + ', '.join(f"[{name}]({rel}../guides/{p})" for name, p in GUIDES[t]) + f", [domain-rules]({rel}../guides/general/domain-rules.md)",
         f"- PRD: {i['prd']}",
         f"- Related discussion: [timeline and blockers]({rel}README.md)", '']
    return L

for n, i in by.items():
    open(os.path.join(out, path_of(n)), 'w').write(kept[n] if n in HAND else '\n'.join(issue_lines(n, i, DET[n], '../')))

# ── README ──
R = ['# Issues', '',
     'The tis3a build, cut from the PRD into issues that each do one job. IDs: `A` api · `W` web · `M` mobile · `C` contracts/cross-app; `<prefix><phase>.<n>`. Rules: guides/general/scope-and-issues.md. Product rules: guides/general/domain-rules.md.', '',
     f"**{len(by)} issues** — " + ', '.join(f"{TRACKS[t]}: {sum(1 for n in by if n[0]==t)} ({fmt_days(sum(by[n]['est'] for n in by if n[0]==t))})" for t in TRACKS) + '.', '',
     '## Timeline', '',
     f"Computed from each issue's estimate and blockers, assuming **one person per track** working 5 days a week and starting an issue only when all its blockers are merged. Total: **{total_weeks} weeks**. Re-run the plan when estimates change.", '',
     '| Week | ' + ' | '.join(TRACKS.values()) + ' |', '| --- |' + ' --- |' * len(TRACKS)]
for w in range(1, total_weeks + 1):
    cells = []
    for t in TRACKS:
        ids = sorted([n for n in by if n[0] == t and wk_s[n] <= w <= wk_e[n]], key=key)
        cells.append(', '.join(ids) or '—')
    R.append(f"| {w} | " + ' | '.join(cells) + ' |')
R += ['', '## Critical path', '', ' → '.join(crit) + f" (ends week {wk_e[crit[-1]]}). A delay on any of these delays the launch.", '']
for p in sorted(PHASES):
    ids = sorted([n for n in by if phase(n) == p], key=lambda n: ('CAWM'.index(n[0]), key(n)))
    R += [f"## {PHASES[p]}", '', '| ID | Title | Pri | Est | Weeks | Blocked by | Blocks |', '| --- | --- | --- | --- | --- | --- | --- |']
    for n in ids:
        i = by[n]
        wks = f"{wk_s[n]}" + (f"–{wk_e[n]}" if wk_e[n] != wk_s[n] else '')
        R.append(f"| {link(n)} | {i['title'].replace('|', '/')} | {i['prio']} | {fmt_days(i['est'])} | {wks} | {', '.join(sorted(i['deps'], key=key)) or '—'} | {', '.join(sorted(blocks[n], key=key)) or '—'} |")
    R.append('')
open(os.path.join(out, 'README.md'), 'w').write('\n'.join(R))
print(f"{len(by)} issues, {total_weeks} weeks; critical path: {' -> '.join(crit)}")
for t in TRACKS: print(t, 'ends day', max(end[n] for n in by if n[0]==t))
