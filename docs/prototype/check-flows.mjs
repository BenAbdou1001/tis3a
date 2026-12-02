// Behaviour checks for the redesigned flows (Today, Week, wrap-up, first run, habits, settings).
// Needs the dev server running. Usage: npm run dev, then npm run check:flows [-- http://localhost:5173]
import { readFileSync } from "node:fs";
import { start, finish, errors, sleep, send, js, go, press, openDialog, check, viewport } from "./cdp.mjs";

// value shown directly above a stat label (<p>value</p><p>label</p>)
const stat = (label) => js(`[...document.querySelectorAll('p')].filter(p => p.textContent.trim() === ${JSON.stringify(label)}).map(p => p.previousElementSibling?.textContent.trim()).find(Boolean) ?? null`);
const body = () => js("document.body.innerText");
// press a button inside a container (default: <main>), matched by aria-label or visible text
const pressIn = (sel, label) => js(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(sel)} + ' button')].find(b => (b.getAttribute('aria-label') ?? b.textContent.trim()) === ${JSON.stringify(label)}); if (!b) throw new Error('no button in ' + ${JSON.stringify(sel)} + ': ' + ${JSON.stringify(label)}); b.focus(); b.click(); return true; })()`);
const pressMain = (label) => pressIn("main", label);

await start();

const mainText = () => js("document.querySelector('main').innerText");
const nowHeader = () => js(`document.querySelector('[data-now-header]')?.textContent.trim() ?? null`);
const timerText = () => js(`document.querySelector('main [role=timer]')?.textContent.trim() ?? null`);
const focusState = () => js(`document.querySelector('main [data-state]')?.dataset.state ?? null`);
const panelText = () => js(`document.querySelector('main [data-state]')?.innerText ?? ''`);
const agendaText = () => js(`document.querySelector('main [data-agenda]')?.innerText ?? ''`);
const navTo = (label) => js(`(() => { const b = [...document.querySelectorAll('nav[aria-label=Main] button')].find(b => b.textContent.trim() === ${JSON.stringify(label)}); b.click(); return true; })()`);

// ── Task 2: state move ───────────────────────────────────────────────────────
await go("?theme=light");
check("figures unchanged after state move: today 5h · 4 sessions", (await nowHeader()) === "5h · 4 sessions today", await nowHeader());
await go("?page=week&theme=light");
const wk = await js(`document.querySelector('[data-week-summary]')?.innerText ?? ''`);
check("figures unchanged after state move: week 11h · 9", wk.includes("11h / 19h") && wk.includes("9 sessions"), wk.replace(/\s+/g, " "));

await go("?theme=light");
await pressMain("Start"); await sleep(1000);
await pressMain("Stop"); await sleep(250);
check("stop under 5 min: not saved", (await body()).includes("Under 5 minutes — not saved"));
let undone = false;
try { await press("Undo"); await sleep(250); undone = true; } catch {}
check("stop under 5 min: Undo saves it", undone && (await nowHeader())?.includes("5 sessions today"), String(await nowHeader()));

// ── Task 3: Today ────────────────────────────────────────────────────────────
// the plan comes from the points (B4 W3 C2): After Fajr → Bakeit, After Dhuhr → Content
await go("?now=10:00&theme=light");
const startBtns = await js(`[...document.querySelectorAll('main button')].map(b => b.textContent.trim())`);
check("one way to start", startBtns.filter((t) => t === "Start").length === 1 && !startBtns.some((t) => ["Pre-declare", "Log past session", "Start session"].includes(t)), startBtns.filter((t) => /Start|Pre-declare|Log past/.test(t)).join(","));
const mt = await mainText();
check("now card shows plan", mt.includes("Bakeit") && mt.includes("Finalize the onboarding empty state") && mt.includes("Goal · 0 of 3 tasks done"));
check("now card says why: area points and goal-first", (await js(`document.querySelector('main [data-reason]')?.textContent ?? ''`)).includes("Bakeit has 4 of 9 points this week · goal tasks come first"), await js(`document.querySelector('main [data-reason]')?.textContent ?? ''`));

await pressMain("30m"); await pressMain("Start"); await sleep(2100);
check("countdown from a duration chip", /^00:2[89]:\d\d$/.test((await timerText()) ?? ""), await timerText());

await go("?now=10:00&theme=light");
await pressMain("Start"); await sleep(1000); await pressMain("Stop"); await sleep(200); await press("Undo"); await sleep(300);
check("finish prompt asks about the task", (await body()).includes('Finished "Finalize the onboarding empty state"?'), (await openDialog())?.title);
try { await press("Yes, done"); } catch {}
await sleep(300);
const afterDone = await mainText();
check("yes, done moves the Now card to the next task", afterDone.includes("Wire up live timer state persistence") && afterDone.includes("Goal · 1 of 3 tasks done"));

await go("?theme=light");
await pressMain("Change"); await sleep(250);
check("change opens 'Work on something else'", (await openDialog())?.title === "Work on something else", JSON.stringify(await openDialog()));
await js(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Work').click()`); await sleep(100);
await press("Close"); await sleep(250);
check("change focus: Now card shows Work", (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Work");
await pressMain("Start"); await sleep(400); await pressMain("Stop"); await sleep(250);
check("change focus leaves the plan alone (Week still 4 pts)", await (async () => { await navTo("Week"); await sleep(300); const t = await mainText(); await navTo("Today"); await sleep(300); return t.includes("7.5h / 8.5h"); })());
check("change focus is per session: back to the plan after it", (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Content");

await go("?now=10:00&theme=light"); // After Fajr is the current block: still on the agenda
await pressMain("After Fajr, 05:15–11:52"); await sleep(250);
const bd = await openDialog();
check("rail block opens its dialog", bd?.title === "Log work · After Fajr" && (await js(`document.querySelector('dialog[open]').innerText`)).includes("What did you work on?"), JSON.stringify(bd));
await press("Log it"); await sleep(250);
check("log past work from the rail", (await nowHeader())?.includes("5 sessions today"), await nowHeader());

await go("?theme=light");
const habitToggles = await js(`document.querySelectorAll('main [data-habits-list] [role=checkbox]').length`);
check("habits list has one toggle per habit (3)", habitToggles === 3, String(habitToggles));

// ── Task 4: Week ─────────────────────────────────────────────────────────────
await go("?page=week&theme=light");
let wt = await mainText();
check("areas show hours against the plan", ["7.5h / 8.5h", "1.5h / 6.5h", "2h / 4h"].every((x) => wt.includes(x)), wt.match(/[\d.]+h \/ [^\n]+/g)?.join(" | "));
check("areas: only goal areas start open", (await js(`[...document.querySelectorAll('main [data-area] > div > button[aria-expanded]')].map(b => b.getAttribute('aria-expanded')).join()`)) === "true,false,false,false");
check("no rebalance history before a change", !wt.includes("Changes this week"));
await pressMain("Rebalance"); await sleep(250);
await press("Decrease Bakeit points"); await sleep(100);
const applyDisabled = () => js(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Apply rebalance')?.disabled`);
check("rebalance to 8 points: Apply disabled", (await applyDisabled()) === true);
await press("Increase Work points"); await sleep(100);
check("rebalance back to 9: Apply enabled", (await applyDisabled()) === false);
await press("Apply rebalance"); await sleep(300);
wt = await mainText();
check("rebalance applies and is kept as history", wt.includes("7.5h / 6.5h") && wt.includes("Changes this week") && wt.includes("Bakeit 4→3 · Work 3→4"), wt.match(/Changes this week[^]*?\n[^\n]+/)?.[0]);

await go("?page=week&theme=light");
await pressMain("Rebalance"); await sleep(250);
await press("Decrease Content points"); await press("Decrease Content points"); await press("Increase Work points"); await press("Increase Work points"); await sleep(100);
await press("Apply rebalance"); await sleep(300);
await navTo("Today"); await sleep(300);
const ag2 = await agendaText();
check("rebalance moves Today's plan: no Content block, After Dhuhr → Bakeit", (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Bakeit" && !/After Maghrib\s*\nContent/.test(ag2), ag2.slice(0, 200));

await go("?page=week&theme=light");
await js(`document.querySelector('main [data-timelog-toggle][aria-expanded=false]')?.click()`); await sleep(150);
const grid = await js(`(() => { const g = [...document.querySelectorAll('[role=table]')].find(t => t.getAttribute('aria-label') === "This week's sessions by time of day"); if (!g) return null;
  const cols = [...g.querySelectorAll('[role=cell]')];
  return { heads: [...g.querySelectorAll('[role=columnheader]')].map(h => h.textContent.trim()), perDay: cols.map(c => c.querySelectorAll('button').length),
    prayers: g.querySelectorAll('[data-prayer]').length, firstHour: g.querySelector('[data-hour]')?.textContent.trim(), night: !!g.querySelector('[data-night]') }; })()`);
check("time grid: 7 days from Mon 30 Jun", grid?.heads.length === 7 && grid.heads[0].startsWith("Mon 30 Jun"), JSON.stringify(grid?.heads));
check("time grid: 5 sessions Mon, 4 Tue", grid?.perDay[0] === 5 && grid?.perDay[1] === 4, JSON.stringify(grid?.perDay));
check("time grid: 35 prayer markers", grid?.prayers === 35, String(grid?.prayers));
check("time grid: starts 03:00, no Night band", grid?.firstHour === "03:00" && grid?.night === false, JSON.stringify(grid));

await pressMain("Log session"); await sleep(250);
await js(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Custom').click()`); await sleep(150);
await js(`(() => { const i = [...document.querySelectorAll('dialog[open] label')].find(l => l.textContent.includes('Start time')).querySelector('input'); i.focus(); i.select(); return true; })()`);
await send("Input.insertText", { text: "00:30" }); await sleep(100);
await press("Log it"); await sleep(300);
const night = await js(`document.querySelectorAll('[data-night] button').length`);
check("night session lands in the Night band", night === 1, String(night));

await js(`document.querySelectorAll('main [data-area] > div > button[aria-expanded=false]').forEach(b => b.click())`); await sleep(150);
wt = await mainText();
check("parked task reads Parked", /Redesign org dashboard\s*\n?\s*Parked/.test(wt), wt.match(/Redesign org dashboard[^\n]*\n?[^\n]*/)?.[0]);

// ── Task 5: week wrap-up ─────────────────────────────────────────────────────
const h1 = () => js(`document.querySelector('main h1')?.textContent.trim() ?? null`);
const typeInto = async (labelText, text) => {
  await js(`(() => { const l = [...document.querySelectorAll('label')].find(l => l.querySelector('span')?.textContent.trim() === ${JSON.stringify(labelText)}); const i = l.querySelector('input,textarea'); i.focus(); i.select?.(); return true; })()`);
  await send("Input.insertText", { text }); await sleep(150);
};
const btnDisabled = (label) => js(`[...document.querySelectorAll('main button')].find(b => b.textContent.trim() === ${JSON.stringify(label)})?.disabled ?? null`);
const navCurrent = () => js(`document.querySelector('nav[aria-label=Main] [aria-current=page]')?.textContent.trim()`);

await go("?page=week&theme=light");
await pressMain("Wrap up the week"); await sleep(300);
check("wrap-up opens from Week", (await h1()) === "Wrap up week 27", await h1());
let rt = await mainText();
check("recap: priority gap and goal progress", rt.includes("Bakeit: planned 44% · got 68%") && rt.includes("Goal · 0 of 3 tasks done"));
check("recap: 0-point area reads 0% without NaN", rt.includes("Org Projects: planned 0% · got 0%") && !rt.includes("NaN"));
await pressMain("Achieved"); await sleep(150);
check("verdict vs progress insight", (await mainText()).includes("You marked the goal achieved with 3 goal tasks still open. Were they needed?"));
await pressMain("Next"); await sleep(200);
const carried = await js(`document.querySelectorAll('main [role=checkbox][aria-checked=true]').length`);
check("carry over: 7 unfinished this-week tasks pre-ticked", carried === 7, String(carried));
await pressMain("Next"); await sleep(200);
check("next week: Start disabled with an empty goal", (await btnDisabled("Start week 28")) === true, String(await btnDisabled("Start week 28")));
await typeInto("Goal", "Launch the Bakeit beta to ten users");
check("next week: Start enabled with a goal and 9 points", (await btnDisabled("Start week 28")) === false);
await pressMain("Start week 28"); await sleep(400);
check("finishing plans week 28 and lands on Today", (await body()).includes("Week 28 planned") && (await navCurrent()) === "Today", await navCurrent());

// ── Task 6: first run ────────────────────────────────────────────────────────
await go("?page=welcome&theme=light");
check("first run: no password fields", (await js(`document.querySelectorAll('input[type=password]').length`)) === 0);
check("first run: no sidebar", (await js(`document.querySelectorAll('nav[aria-label=Main]').length`)) === 0);
await pressMain("Continue with Google"); await sleep(250);
const pt = await mainText();
check("first run: today's prayer times", pt.includes("04:45") && pt.includes("22:18") && pt.includes("You're in Algiers"));
await pressMain("Looks right"); await sleep(250);
check("first run: plan step", (await h1()) === "Plan your first week", await h1());
check("first run: every area starts at 0", (await mainText()).includes("0 / 9 pts"));
await pressMain("Add area"); await sleep(200);
await send("Input.insertText", { text: "Thesis" }); await sleep(150);
for (let i = 0; i < 9; i++) { await press("Increase Thesis points"); await sleep(40); }
check("first run: new area takes all 9 points", (await mainText()).includes("9 / 9 pts"));
await typeInto("Goal", "Submit the thesis draft chapter");
await pressMain("Start my week"); await sleep(400);
check("first run lands on Today", (await navCurrent()) === "Today" && (await mainText()).includes("Submit the thesis draft chapter"), await navCurrent());

// ── Task 7: habits ───────────────────────────────────────────────────────────
await go("?theme=light");
await pressMain("Open Quran"); await sleep(250);
const hs = await openDialog();
const hsText = hs ? await js(`document.querySelector('dialog[open]').innerText`) : "";
check("habit sheet opens with streak", hs?.title === "Quran" && hsText.includes("12 day streak"), JSON.stringify(hs));
check("habit sheet: rest-day line, no best/consistency tiles", /rest day/i.test(hsText) && hsText.includes("Missing one day a week doesn't break the streak.") && !/Best|consistency|Completion/.test(hsText));
await press("Close"); await sleep(200);
await pressMain("Add habit"); await sleep(250);
await send("Input.insertText", { text: "Walk" }); await sleep(100);
await js(`(() => { const sel = document.querySelector('dialog[open] select'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, 'before_maghrib'); sel.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
await press("Save habit"); await sleep(300);
const toggles4 = await js(`document.querySelectorAll('main [data-habits-list] [role=checkbox]').length`);
check("added habit appears in the strip", toggles4 === 4 && (await mainText()).includes("Walk"), String(toggles4));

// ── Task 8: tasks and settings ───────────────────────────────────────────────
const openTask = (title) => js(`(() => { const b = [...document.querySelectorAll('main button')].find(b => b.textContent.trim().startsWith(${JSON.stringify(title)})); b.click(); return true; })()`);
const toggleIn = (label) => js(`(() => { const t = document.querySelector('dialog[open] [role=checkbox][aria-label=${JSON.stringify(label)}]'); if (!t) throw new Error('no toggle ' + ${JSON.stringify(label)}); t.click(); return t.getAttribute('aria-checked'); })()`);
await go("?page=week&theme=light");
await js(`document.querySelectorAll('main [data-area] > div > button[aria-expanded=false]').forEach(b => b.click())`); await sleep(150);
await openTask("Q3 OKR draft — share with team"); await sleep(250);
const ed = await js(`(() => { const d = document.querySelector('dialog[open]'); return { toggles: [...d.querySelectorAll('[role=checkbox]')].map(t => t.getAttribute('aria-label')), text: d.innerText }; })()`);
check("task editor: This week + Part of the goal, no status", ed.toggles.includes("This week") && ed.toggles.includes("Part of the goal") && !/Pending|Parked/.test(ed.text), JSON.stringify(ed.toggles));
await toggleIn("Part of the goal"); await press("Save changes"); await sleep(300);
check("part of the goal adds a goal task", (await mainText()).includes("Goal · 0 of 4 tasks done"));
for (const t of ["Finalize the onboarding empty state", "Wire up live timer state persistence", "Ship the rebalance flow", "Q3 OKR draft — share with team"]) {
  await js(`(() => { const b = [...document.querySelectorAll('main [aria-label="Areas"] button, main section button')].find(b => b.textContent.trim().startsWith(${JSON.stringify(t)}) && !b.closest('[data-goal-panel]')); b.click(); return true; })()`); await sleep(250);
  await toggleIn("Part of the goal"); await press("Save changes"); await sleep(250);
}
await navTo("Today"); await sleep(300);
const noGoal = await mainText();
check("no goal tasks: prompt to define done, no 0 of 0 / NaN", noGoal.includes("Goal · add the tasks that define done") && !noGoal.includes("0 of 0") && !noGoal.includes("NaN"));

await go("?page=settings&theme=light");
const st = await js(`({ rows: document.querySelectorAll('main section').length, pw: document.querySelectorAll('input[type=password]').length, text: document.querySelector('main').innerText })`);
check("settings: five sections, no password, no old tabs", st.rows === 5 && st.pw === 0 && !/Prayer Blocks|\bTasks\b/.test(st.text), JSON.stringify({ rows: st.rows, pw: st.pw }));
check("settings: account, location, week start, data", ["Account", "ahmad@example.com", "Signed in with Google", "Location & prayer times", "Algiers, Algeria · ISNA", "Week starts on", "Your data", "Export", "Delete account"].every((x) => st.text.includes(x)));

// ── Task 9: shell ────────────────────────────────────────────────────────────
await go("?theme=light");
const nav = await js(`[...document.querySelectorAll('nav[aria-label=Main] button')].map(b => b.textContent.trim())`);
check("navigation is Today, Week and Insights", JSON.stringify(nav) === '["Today","Week","Insights"]', JSON.stringify(nav));
await press("Account menu"); await sleep(250);
const pm = await openDialog();
const pmText = pm ? await js(`document.querySelector('dialog[open]').innerText`) : "";
check("profile opens a menu with Settings and Sign out", pm?.title === "Ahmad" && pmText.includes("Settings") && pmText.includes("Sign out"), JSON.stringify(pm));
await press("Sign out"); await sleep(300);
check("sign out goes to the first run", (await mainText()).includes("Continue with Google"));
await go("?page=sessions&theme=light");
check("unknown ?page= falls back to Today", (await h1()) === "Good afternoon, Ahmad", await h1());
const appLines = readFileSync(new URL("../src/app/App.tsx", import.meta.url), "utf8").split("\n").length;
check("App.tsx is the shell (< 600 lines)", appLines < 600, `${appLines} lines`);

// ── Final review fixes ───────────────────────────────────────────────────────
await go("?theme=light");
await pressMain("After Dhuhr, 13:22–15:30"); await sleep(250);
const curLen = await js(`({ pressed: [...document.querySelectorAll('dialog[open] [aria-pressed=true]')].map(b => b.textContent.trim()), msg: document.querySelector('dialog[open] #log-time-msg')?.textContent ?? '', custom: !!document.querySelector('dialog[open] [data-log-custom]') })`);
check("current block: default starts after the last session and ends by now (15m preset, 14:05–14:20)", curLen.pressed.includes("15m") && curLen.msg.includes("14:05–14:20") && !curLen.custom, JSON.stringify(curLen));
const chip1h = await js(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === '1h').disabled`);
check("a length that would end after now can't be picked", chip1h === true, String(chip1h));
await js(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Custom').click()`); await sleep(150);
await js(`(() => { const i = [...document.querySelectorAll('dialog[open] label')].find(l => l.textContent.includes('End time')).querySelector('input'); i.focus(); i.select(); return true; })()`);
await send("Input.insertText", { text: "15:05" }); await sleep(150);
const late = await js(`({ off: [...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Log it').disabled, msg: document.querySelector('dialog[open] #log-time-msg')?.textContent ?? '' })`);
check("can't log work that ends after now — says so and offers the fix", late.off === true && late.msg.includes("ends after now (14:20)") && late.msg.includes("End at 14:20"), JSON.stringify(late));
await press("Cancel"); await sleep(200);

await pressMain("Sport done today"); await sleep(150);
await pressMain("Open Sport"); await sleep(250);
check("checking a habit off today extends its streak", (await js(`document.querySelector('dialog[open]').innerText`)).includes("5 day streak"));
await press("Close"); await sleep(200);

await pressMain("Before Maghrib, 19:11–20:11"); await sleep(250);
await js(`[...document.querySelectorAll('dialog[open] [aria-label="Use this time for"] button')].find(b => b.textContent.trim() === 'Focus').click()`); await sleep(100);
await press("Close"); await sleep(200);
await navTo("Week"); await sleep(300); await pressMain("Wrap up the week"); await sleep(300);
await pressMain("Next"); await sleep(150); await pressMain("Next"); await sleep(250);
const bm = await js(`document.querySelector('[data-plan-preview] [data-block="before_maghrib"]')?.innerText.replace(/\\s+/g, ' ') ?? null`);
check("block set to Focus gets an area in next week's preview", !!bm && /Before Maghrib .*(Bakeit|Work|Content)/.test(bm), JSON.stringify(bm));

// ── Fixed-time habits: Today ─────────────────────────────────────────────────
const habitRow = (name) => js(`document.querySelector('main [data-habit=${JSON.stringify(name)}]')?.innerText.replace(/\\s+/g, ' ').trim() ?? null`);
await go("?theme=light");
check("habit rows show their time state", (await habitRow("Sport"))?.includes("at 15:30") && (await habitRow("Quran"))?.includes("Done"), `${await habitRow("Sport")} | ${await habitRow("Quran")}`);
await pressMain("Quran done today"); await sleep(150);
check("unchecked after its time: missed, do it today", (await habitRow("Quran"))?.includes("Missed 05:15 · do it today"), await habitRow("Quran"));
await pressMain("Quran done today"); await sleep(150);
check("checked after its time: done late", (await habitRow("Quran"))?.includes("Done late"), await habitRow("Quran"));
await pressMain("Open Quran"); await sleep(250);
check("late check-off still counts for the streak", (await js(`document.querySelector('dialog[open]').innerText`)).includes("12 day streak"));
await press("Close"); await sleep(150);

await go("?now=15:40&theme=light");
check("during a habit's time the Now card shows it", (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Sport" && (await mainText()).includes("until 16:30"));
await pressMain("Done"); await sleep(200);
check("done from the Now card: on time, back to the plan", (await habitRow("Sport"))?.includes("Done") && !(await habitRow("Sport"))?.includes("late"), await habitRow("Sport"));

await go("?theme=light");
await pressMain("After Dhuhr, 13:22–15:30"); await sleep(250);
const useOpts = await js(`[...document.querySelectorAll('dialog[open] [aria-label="Use this time for"] button')].map(b => b.textContent.trim())`);
check("blocks are Focus or Rest", JSON.stringify(useOpts) === '["Focus","Rest"]', JSON.stringify(useOpts));
await js(`[...document.querySelectorAll('dialog[open] [aria-label="Use this time for"] button')].find(b => b.textContent.trim() === 'Rest').click()`); await sleep(100);
await press("Close"); await sleep(200);
check("current block set to Rest: Now card reads Rest", (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Rest" && (await btnDisabled("Start")) === true);

// ── Settings → Your day; on-time record ─────────────────────────────────────
const sheetText = async (name) => { await pressMain(`Open ${name}`); await sleep(250); const t = await js(`document.querySelector('dialog[open]').innerText`); await press("Close"); await sleep(150); return t; };
await go("?theme=light");
const qs = await sheetText("Quran");
check("habit sheet: on-time record", qs.includes("On time 9 of last 11 days"), qs.match(/On time[^\n]*/)?.[0]);
const ss = await sheetText("Sport");
check("habit sheet: slipping nudge", ss.includes("On time 5 of last 9 days") && ss.includes("Sport keeps slipping from 15:30. Keep the time, or move it in Settings."), ss.match(/On time[^\n]*|[^\n]*slipping[^\n]*/g)?.join(" | "));
check("habit sheet: no nudge when on time", !qs.includes("keeps slipping"));

await go("?page=settings&theme=light");
const yd = await js(`(() => { const s = [...document.querySelectorAll('main section')].find(x => x.querySelector('h2')?.textContent === 'Your day'); return s ? s.innerText.replace(/\\s+/g, ' ') : null; })()`);
check("settings: Your day lists habit times and blocks", !!yd && yd.includes("Quran") && yd.includes("After Fajr · 30m · 05:15–05:45") && yd.includes("Before Asr · 1h · 15:30–16:30") && yd.includes("After Dhuhr"), yd?.slice(0, 160));
await pressMain("Edit Sport"); await sleep(250);
await js(`[...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === '30m').click()`); await sleep(100);
await press("Save"); await sleep(250);
const yd2 = await js(`[...document.querySelectorAll('main section')].find(x => x.querySelector('h2')?.textContent === 'Your day').innerText.replace(/\\s+/g, ' ')`);
check("settings: moving a habit's length moves its time", yd2.includes("Before Asr · 30m · 16:00–16:30"), yd2.match(/Sport[^S]*/)?.[0]);
const blockSeg = await js(`[...document.querySelectorAll('main [role=group]')].map(g => g.getAttribute('aria-label')).filter(l => l?.endsWith('use this time for')).length`);
check("settings: every block is Focus or Rest", blockSeg === 10, String(blockSeg));

// ── Schedule choice ──────────────────────────────────────────────────────────
await go("?page=week&theme=light");
await pressMain("Wrap up the week"); await sleep(250); await pressMain("Next"); await sleep(150); await pressMain("Next"); await sleep(250);
const modes = await js(`[...document.querySelectorAll('[aria-label="How should the week be arranged?"] button')].map(b => b.textContent.trim() + ':' + b.getAttribute('aria-pressed'))`);
check("plan offers two ways to arrange the week", JSON.stringify(modes) === '["Arrange it for me:true","Just my hours:false"]', JSON.stringify(modes));
await pressMain("Just my hours"); await sleep(150);
const ht = await mainText();
check("just my hours: no schedule preview, hours per area", (await js(`document.querySelectorAll('[data-block]').length`)) === 0 && ht.includes("Bakeit · ~8.5h this week"), ht.match(/Bakeit · [^\n]*/)?.[0]);
await typeInto("Goal", "Ship the beta to ten users this week");
await pressMain("Start week 28"); await sleep(400);
check("just my hours on Today: asks what you're working on", (await mainText()).includes("What are you working on?") && (await btnDisabled("Start")) === true);
await js(`[...document.querySelectorAll('main [aria-label="What are you working on?"] button')].find(b => b.textContent.startsWith('Work')).click()`); await sleep(150);
check("picking an area enables Start", (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Work" && (await btnDisabled("Start")) === false);

// ── Today redesign: the seven states and their transitions ──────────────────
// 1. Empty day
await go("?scenario=empty&now=06:00&theme=light");
check("empty day: nothing logged yet", (await nowHeader()) === "0h · 0 sessions today", await nowHeader());
check("empty day: focus panel suggests the plan", (await focusState()) === "ready" && (await js(`document.querySelector('[data-now-area]')?.textContent.trim()`)) === "Bakeit");
check("empty day: agenda starts at the current block", !(await agendaText()).includes("Earlier today") && (await agendaText()).includes("After Fajr"), (await agendaText()).slice(0, 80));
check("empty day: Quran missed its time", (await habitRow("Quran"))?.includes("Missed 05:15 · do it today"), await habitRow("Quran"));

// 2. Normal day
await go("?theme=light");
check("normal: greeting and overview", (await mainText()).includes("Good afternoon, Ahmad") && (await mainText()).includes("Habits 1 of 3") && (await mainText()).includes("Asr 16:30 in 2h 10m"));
check("normal: focus panel shows the planned area and why", (await focusState()) === "ready" && (await panelText()).includes("Content") && (await panelText()).includes("until 15:30") && (await panelText()).includes("From your plan"), (await panelText()).slice(0, 160));
const ag = await agendaText();
check("agenda: only the rest of the day, now line, prayer anchors", !ag.includes("Earlier today") && !ag.includes("After Fajr") && ag.includes("Now 14:20") && /16:30\s*\nAsr\s*\nin 2h 10m/.test(ag) && !ag.includes("Sketch onboarding"), ag.slice(0, 160));
await pressMain("Log earlier work"); await sleep(250);
check("agenda: earlier work is logged from the header", (await openDialog())?.title === "Log a session", JSON.stringify(await openDialog()));
await press("Close"); await sleep(200);
await pressMain("Sport at 15:30"); await sleep(150);
check("agenda habit shares state with the Habits list", (await habitRow("Sport"))?.includes("Done") && (await mainText()).includes("Habits 2 of 3"), await habitRow("Sport"));

// 3–4. Active → paused → active → saved (inline) → ready  (After Fajr: Bakeit's goal task)
await go("?now=10:00&theme=light");
await pressMain("Start"); await sleep(1100);
const big = await js(`parseFloat(getComputedStyle(document.querySelector('main [role=timer]')).fontSize)`);
check("active: the timer is the dominant element", (await focusState()) === "running" && big >= 40, `${await focusState()} ${big}px`);
await pressMain("Pause"); await sleep(150);
check("paused: distinct state, Resume first", (await focusState()) === "paused" && (await panelText()).includes("Paused") && (await btnDisabled("Resume")) === false);
await pressMain("Resume"); await sleep(150);
check("resume returns to running", (await focusState()) === "running");
await pressMain("Stop"); await sleep(200); await press("Undo"); await sleep(300);
check("saved: inline confirmation, no dialog", (await focusState()) === "saved" && (await panelText()).includes('Finished "Finalize the onboarding empty state"?') && (await openDialog()) === null);
check("saved: exactly one session added", (await nowHeader())?.includes("5 sessions today"), await nowHeader());
await pressMain("Start"); await sleep(400);
check("starting again answers 'not yet' and starts one timer", (await focusState()) === "running" && !(await panelText()).includes("Finished") && (await nowHeader())?.includes("5 sessions today"));
await pressMain("Stop"); await sleep(200);
await go("?now=10:00&theme=light");
await pressMain("Start"); await sleep(400); await pressMain("Stop"); await sleep(200); await press("Undo"); await sleep(300);
await pressMain("Not yet"); await sleep(200);
check("not yet: back to ready with the same task", (await focusState()) === "ready" && (await panelText()).includes("Finalize the onboarding empty state"));

// 5. Upcoming prayer
await go("?now=12:40&theme=light");
check("prayer within 15 min is announced", (await panelText()).includes("Dhuhr in 12 min"), (await panelText()).slice(0, 160));
await pressMain("1h"); await sleep(100);
check("a duration past the prayer is called out", (await panelText()).includes("Ends 13:40 — after Dhuhr 12:52"));
await go("?now=12:52&theme=light");
check("on the prayer minute the next prayer is the following one", !(await mainText()).includes("in 0 min") && (await mainText()).includes("Asr 16:30 in"), (await mainText()).match(/Asr[^\n·]*/)?.[0]);

// 6. Completed day
await go("?scenario=complete&now=22:30&theme=light");
check("completed: subtle day-complete mark", (await mainText()).includes("Day complete"));
// 7. Review (after Maghrib)
check("after Maghrib the review is on the page", (await mainText()).includes("Review and close"));
await pressMain("Review and close"); await sleep(250);
const rv = await js(`document.querySelector('dialog[open]')?.innerText ?? ''`);
check("review dialog: unfinished work and tomorrow", (await openDialog())?.title === "Close the day" && rv.includes("Tomorrow starts with After Fajr") && rv.includes("Worked on today"), rv.slice(0, 120));
await press("Close"); await sleep(150);
await go("?theme=light");
check("before Maghrib the review is only in the header", !(await mainText()).includes("Review and close") && (await js(`!![...document.querySelectorAll('main button')].find(b => b.textContent.trim() === 'Close today')`)));

// ── Week redesign ────────────────────────────────────────────────────────────
const weekView = () => js(`document.querySelector('main [data-week-view]')?.dataset.weekView ?? null`);
await go("?page=week&theme=light");
check("week: one summary led by hours against the target", (await js(`document.querySelectorAll('main [data-week-summary]').length`)) === 1 && (await js(`document.querySelector('main [data-week-summary]').innerText`)).includes("/ 19h focus target"));
check("week: habits, focus blocks and day-by-day live on Insights, not here", !(await js(`!!document.querySelector('main [data-week-habit], main [data-focus-row], main [data-day-by-day]')`)));
check("time log starts collapsed", (await js(`document.querySelector('main [data-timelog-toggle]').getAttribute('aria-expanded')`)) === "false" && !(await js(`!!document.querySelector('main [role=table]')`)));
await js(`document.querySelector('main [data-timelog-toggle][aria-expanded=false]')?.click()`); await sleep(150);
// time log readability
const tl = await js(`(() => { const g = [...document.querySelectorAll('[role=table]')].find(t => t.getAttribute('aria-label') === "This week's sessions by time of day");
  const btns = [...g.querySelectorAll('[role=cell] button')]; const label = (l) => btns.find(b => b.getAttribute('aria-label').startsWith(l))?.innerText.trim();
  return { legend: document.querySelector('main [data-legend]')?.innerText ?? '', long: label('Bakeit · 05:20'), short: label('Bakeit · 13:35'), bands: g.querySelectorAll('[data-focus-band]').length,
    wed: g.querySelectorAll('[role=cell]')[2].innerText.trim(), hour: g.querySelector('[data-hour]')?.textContent.trim() }; })()`);
check("time log: legend explains sessions, focus blocks and prayers", ["Logged session", "Focus block", "Prayer"].every((x) => tl.legend.includes(x)), tl.legend);
check("time log: tall sessions are labelled, short ones stay clean", tl.long?.includes("Bakeit") && tl.long?.includes("Finalize") && tl.short === "", JSON.stringify([tl.long, tl.short]));
check("time log: focus blocks drawn behind sessions", tl.bands > 0, String(tl.bands));
check("time log: future days read 'ahead', range from earliest Fajr − 1h", tl.wed.split("\n").at(-1) === "ahead" && tl.hour === "03:00", JSON.stringify([tl.wed, tl.hour]));
check("time log: focus bands name the planned area on days ahead", tl.wed.startsWith("Bakeit\nWork\nContent\nWork\nWork\nContent"), JSON.stringify(tl.wed));
// weekly plan
const wp = await mainText();
const planText = await js(`[...document.querySelectorAll('main section')].find(x => x.querySelector('h2')?.textContent === 'Weekly plan')?.innerText ?? ''`);
check("plan: each goal task appears once in the plan", (planText.match(/Finalize the onboarding empty state/g) ?? []).length === 1, String((planText.match(/Finalize the onboarding empty state/g) ?? []).length));
check("plan: goal tasks marked inside their area, worked-on state named", /Wire up live timer state persistence\s*\n?\s*Goal\s*\n?\s*Worked on/.test(wp), wp.match(/Wire up live timer[^\n]*\n?[^\n]*\n?[^\n]*/)?.[0]);
check("plan: not-this-week tasks folded", wp.includes("Not this week (1)") && !wp.includes("Sketch new sign-in artwork"));
await js(`[...document.querySelectorAll('main [data-not-this-week]')][0].click()`); await sleep(150);
check("plan: expanding shows them", (await mainText()).includes("Sketch new sign-in artwork"));
await press('Mark "Ship the rebalance flow" done'); await sleep(200);
check("plan: done is one state (goal progress follows)", (await mainText()).includes("Goal · 1 of 3 tasks done"));
await navTo("Today"); await sleep(300);
check("done is the same on Today", (await mainText()).includes("Goal · 1 of 3 tasks done"));
await navTo("Week"); await sleep(300);
// rebalance compact + contextual
await pressMain("Rebalance"); await sleep(200); await press("Decrease Bakeit points"); await press("Increase Work points"); await press("Apply rebalance"); await sleep(300);
const rh = await js(`document.querySelector('main [data-areas] [data-rebalance-history]')?.innerText.replace(/\\s+/g, ' ') ?? null`);
check("rebalance history: one line inside Areas", !!rh && rh.includes("Bakeit 4→3 · Work 3→4"), rh);
// week navigation: honest states, nothing created
await pressMain("Previous week"); await sleep(200);
check("previous week: honest unavailable state", (await weekView()) === "previous" && (await mainText()).includes("Week 26") && (await mainText()).includes("isn't kept"));
await pressMain("Next week"); await pressMain("Next week"); await sleep(200);
check("upcoming week: not planned yet, no workflow started", (await weekView()) === "upcoming" && (await mainText()).includes("Week 28") && (await mainText()).includes("not planned yet") && (await h1()) !== "Wrap up week 27");
await pressMain("This week"); await sleep(200);
check("back to this week, plan unchanged", (await weekView()) === "current" && (await mainText()).includes("Goal · 1 of 3 tasks done"));
check("before Sunday the wrap-up is quiet", (await js(`document.querySelector('main [data-wrapup]')?.dataset.wrapup`)) === "quiet" && (await mainText()).includes("The week closes Sunday"));
await go("?page=week&day=sun&theme=light");
check("on Sunday the wrap-up is the main action", (await js(`document.querySelector('main [data-wrapup]')?.dataset.wrapup`)) === "primary");
// phone
await viewport(390);
await go("?page=week&theme=light");
await js(`document.querySelector('main [data-timelog-toggle]').click()`); await sleep(150);
const ph = await js(`({ tabs: !!document.querySelector('main [aria-label="Day"]'), cols: document.querySelectorAll('[role=table] [role=cell]').length, wide: document.documentElement.scrollWidth > innerWidth })`);
check("phone: one day at a time with day tabs, no sideways scroll", ph.tabs && ph.cols === 1 && !ph.wide, JSON.stringify(ph));
await pressMain("Mon"); await sleep(150);
check("phone: day tabs switch the day", (await js(`document.querySelectorAll('[role=table] [role=cell] button').length`)) === 5);
await viewport(1440, 900, false);

// ── Prayer time, area edits, honest stubs ──────────────────────────────────
await go("?now=20:30&theme=light");
check("prayer time: focus card shows the prayer and what's next", (await focusState()) === "prayer" && (await panelText()).includes("Maghrib · prayer time") && (await panelText()).includes("Next: After Maghrib"), (await panelText()).slice(0, 120));
check("prayer time: agenda marks the prayer as now", (await js(`document.querySelector('main [data-prayer-now]')?.innerText ?? ''`)).includes("Now 20:30"));
await go("?page=week&theme=light");
await pressMain("Edit Bakeit"); await sleep(250);
await js(`(() => { const el = document.querySelector('dialog[open] input[data-autofocus]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, 'Bakeit App'); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
await press("Save changes"); await sleep(300);
check("area edit saves: new name on Week and Today", (await mainText()).includes("Bakeit App") && await (async () => { await navTo("Today"); await sleep(300); return (await mainText()).includes("Bakeit App"); })());
await go("?page=settings&theme=light");
check("week start is labelled as not applied", (await mainText()).includes("Not applied in this prototype yet"));

// ── Log a past session: any day this week, any length, on a task ────────────
const setField = async (label, text) => { await js(`(() => { const i = [...document.querySelectorAll('dialog[open] label')].find(l => l.textContent.includes(${JSON.stringify(label)})).querySelector('input'); i.focus(); i.select(); return true; })()`); await send("Input.insertText", { text }); await sleep(100); };
const dlgBtn = (t) => js(`(() => { const b = [...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === ${JSON.stringify(t)}); if (!b) throw new Error('no ' + ${JSON.stringify(t)}); b.click(); return true; })()`).then(() => sleep(120));
await go("?page=week&theme=light");
await js(`document.querySelector('main [data-timelog-toggle][aria-expanded=false]')?.click()`); await sleep(150);
const pick = (sel, value) => js(`(() => { const el = document.querySelector('dialog[open] ' + ${JSON.stringify(sel)}); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`).then(() => sleep(120));
await pressMain("Mon 30 Jun: log a session"); await sleep(250);
const opened = await js(`({ custom: !!document.querySelector('dialog[open] [data-log-custom]'), pressed: [...document.querySelectorAll('dialog[open] [aria-pressed=true]')].map(b => b.textContent.trim()) })`);
check("log from a day header: that day is selected; a fitting preset is picked and the times stay hidden", (await js(`document.querySelector('dialog[open] [data-log-day] [aria-pressed=true]')?.getAttribute('aria-label')`)) === "Mon, 30 Jun" && opened.custom === false && opened.pressed.includes("1h"), JSON.stringify(opened));
const cal = await js(`({ days: [...document.querySelectorAll('dialog[open] [data-log-day] button')].map(b => b.disabled), presets: [...document.querySelectorAll('dialog[open] fieldset button')].map(b => b.textContent.trim()).filter(t => /^(\\d+m|\\d+h( \\d+m)?|Custom)$/.test(t)) })`);
check("log: a week calendar (days ahead disabled) and presets 15m–3h + Custom", JSON.stringify(cal.days) === "[false,false,true,true,true,true,true]" && cal.presets.join(",") === "15m,30m,45m,1h,1h 30m,2h,3h,Custom", JSON.stringify(cal));
await dlgBtn("Work");
const taskOpts = await js(`[...document.querySelector('dialog[open] [data-log-task]').options].map(o => o.textContent)`);
check("log: the task is a select of the area's open tasks, suggested one first", (await js(`document.querySelector('dialog[open] [data-log-task]').selectedOptions[0].textContent`)) === "Q3 OKR draft — share with team" && taskOpts.length === 3, JSON.stringify(taskOpts));
await pick("[data-log-task]", "4");
await dlgBtn("Custom");
await setField("Start time", "15:00"); await setField("End time", "16:10");
const lenTxt = await js(`document.querySelector('dialog[open] [data-log-length]').textContent.trim()`);
check("log session: free start–end gives any length (1h 10m)", lenTxt === "1h 10m", lenTxt);
await dlgBtn("Log it"); await sleep(300);
await js(`[...document.querySelectorAll('main [data-area="work"] button[aria-expanded=false]')][0]?.click()`); await sleep(150);
const wk2 = await mainText();
const mon = await js(`document.querySelector('main [role=cell][aria-label^="Mon:"]')?.getAttribute('aria-label') ?? ''`);
check("log session on a past day counts on that day and moves its task", mon === "Mon: 6 sessions" && /Q3 OKR draft — share with team\s*\nWorked on/.test(wk2), mon);
await go("?now=10:00&theme=light"); // After Fajr is the current block: still on the agenda
await pressMain("After Fajr, 05:15–11:52"); await sleep(250);
await dlgBtn("Custom");
await setField("Start time", "05:30");
const ov = await js(`({ msg: document.querySelector('dialog[open] [role=status]')?.textContent ?? '', off: [...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Log it').disabled })`);
check("log session: overlapping an existing session is blocked", ov.off === true && ov.msg.includes("Overlaps"), JSON.stringify(ov));

// log modal: one-tap fix, summary, Enter logs, Undo removes
await go("?theme=light");
await pressMain("After Dhuhr, 13:22–15:30"); await sleep(250);
await dlgBtn("Custom");
await setField("End time", "16:05");
await dlgBtn("End at 14:20");
const fixed = await js(`({ off: [...document.querySelectorAll('dialog[open] button')].find(b => b.textContent.trim() === 'Log it').disabled, sum: document.querySelector('dialog[open] [data-log-summary]')?.textContent ?? '' })`);
check("log modal: the fix makes it valid, footer says what will be saved", fixed.off === false && fixed.sum.includes("14:05–14:20 · 15m"), JSON.stringify(fixed));
await js(`(() => { const i = [...document.querySelectorAll('dialog[open] label')].find(l => l.textContent.includes('End time')).querySelector('input'); i.focus(); return true; })()`);
for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) });
await sleep(300);
check("log modal: Enter in a time field logs it", (await openDialog()) === null && (await nowHeader())?.includes("5 sessions today"), await nowHeader());
await press("Undo"); await sleep(250);
check("log modal: Undo removes the logged session", (await nowHeader())?.includes("4 sessions today"), await nowHeader());

check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
finish();
