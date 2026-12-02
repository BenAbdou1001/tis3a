# Issue plan source

Edit the issue data (`issues_*.py`), then regenerate every issue file and the timeline:

```sh
python3 issues/.plan/render_issues.py issues && npx prettier --write issues
```

The renderer checks that every blocker exists and that there is no cycle, computes each issue's "Blocks" list, and
schedules the tracks (one person per track, 5 days a week). Only `issues/{api,web,mobile,cross}` and `issues/README.md`
are rewritten.
