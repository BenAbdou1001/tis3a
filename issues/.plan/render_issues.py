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

# only the generated folders are replaced; the plan source in out/.plan stays
for d in DIR.values():
    shutil.rmtree(os.path.join(out, d), ignore_errors=True)
    os.makedirs(os.path.join(out, d))

for n, i in by.items():
    rel = '../'
    lines = [f"# {n} — {i['title']}", '',
             f"| App | Phase | Priority | Estimate | Planned | PRD |", '| --- | --- | --- | --- | --- | --- |',
             f"| {TRACKS[n[0]]} | {phase(n)} | {i['prio']} | {fmt_days(i['est'])} | week {wk_s[n]}" + (f"–{wk_e[n]}" if wk_e[n] != wk_s[n] else '') + f" | {i['prd']} |", '',
             '**Blocked by:** ' + (', '.join(link(d, rel) for d in sorted(i['deps'], key=key)) or 'nothing — can start at once'), '',
             '**Blocks:** ' + (', '.join(link(b, rel) for b in sorted(blocks[n], key=key)) or 'nothing'), '',
             '## Scope', '', *[f"- {s}" for s in i['scope']], '',
             '## Out of scope', '', *([f"- {s}" for s in i['out']] or ['- Anything not listed in Scope.']), '',
             '## Acceptance criteria', '', *[f"- [ ] {s}" for s in i['ac']], '',
             '## Definition of done', '',
             '- [ ] Every acceptance criterion has a test; `pnpm check` passes.',
             '- [ ] Built with the generator; architecture checker green.',
             '- [ ] Contracts, mappers and MSW handlers updated together (if the wire changed).',
             '- [ ] Guides read: ' + {'C': 'guides/general', 'A': 'guides/backend', 'W': 'guides/frontend', 'M': 'guides/mobile'}[n[0]] + ', guides/general/domain-rules.md.', '']
    open(os.path.join(out, path_of(n)), 'w').write('\n'.join(lines))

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
