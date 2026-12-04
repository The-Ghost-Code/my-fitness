# QA and release plan

Run `python scripts/check.py` for static checks. Set up Playwright with `npm ci` and `npx playwright install chromium webkit`, then run `npm test`. Use disposable browser profiles and synthetic backups for manual recovery tests.

The browser suite exercises core logging and reload, legacy backup migration, invalid and unreadable data recovery, a partial circuit across reload, bike and run activity logging, running mileage transfer, records, welcome and username, offline logging, calendar completion, and quick timer controls. Chromium also exercises a simulated worker upgrade. Use an iPhone to check installation, standalone display, keyboard and touch behavior, and Airplane Mode.

The v4 audit found that existing logs offer deletion and re-entry for corrections, and the exercise library shows category and equipment without expandable definitions. Detailed calendar, routine editing and broader accessibility scenarios remain in the manual checklist.

| ID | Scenario | Expected result |
|---|---|---|
| RUN-01 | Add 0.25 and 1.5 mi on same date | Total 1.75; goal/history correct; reload persists. |
| RUN-02 | Change month/year, cross Dec/Jan | Correct period totals and goals. |
| WAT-01 | Add 8, 12, 16 oz | 36 oz = 4.5 cups; deleting entry recalculates. |
| WAT-02 | Change date/goal; invalid custom values | Date isolation; valid goal saved; invalid entries rejected. |
| ROUT-01 | Build routine with strength, plank, lap, sprint; reorder/save/reopen | Correct order, units, sets and targets. |
| ROUT-02 | Duplicate/edit/delete template after completion | History unchanged; schedule references handled safely. |
| ROUT-03 | Add custom exercise, filter/search, reload | Custom exercise persists; identity stable. |
| SES-01 | Start routine, enter actual weight/reps, complete set, reload | Actual results and progress restored; template unchanged. |
| SES-02 | Circuit two rounds, multiple sets, finish partially/fully | Correct round/set counts and actual totals; intentional partial completion behavior. |
| SES-03 | Finish lap and sprint, accept mileage transfer | Only completed running distance added once; correct conversion. |
| SES-04 | Decline mileage transfer; double click finish; discard active session | No duplicate entries; discard confirmation; no unwanted mileage. |
| TIMER-01 | Start rest, skip, restart, background/reopen | Countdown based on elapsed time; no negative values. |
| TIMER-02 | Start a preset, end, restart, reload and let expire | Status and remaining time update correctly across screens and reload. |
| TIMER-03 | Start a workout and a custom countdown, then reload | Elapsed workout time and remaining countdown time resume independently. |
| PR-01 | Complete same exercise twice at different weights/reps | Previous results correct; records accurately labeled; deletion recalculates. |
| CAL-01 | Schedule weekly for eight weeks across month boundary | Eight local-date occurrences; duplicate prevention; launch/remove works. |
| CAL-02 | Save a starter, plan it, start it from Calendar and finish | Plan shows as completed and appears once on the selected day. |
| REM-01 | Set and edit a planned workout reminder and export its event | Banner appears when due until the workout starts. The calendar file contains a local start time and display alarm. Verify import and lock-screen alert on iPhone. |
| REM-02 | Set daily drink reminder times, log a drink, advance time and meet the goal | Empty-log check clears after logging. Below-goal check shows the deficit and clears at the goal. |
| WAT-03 | Log coffee, sparkling water and an energy drink | Each adds its full volume to the fluid total. Only still and sparkling water count in the separate water total. |
| SUP-01 | Save a blend, log it, edit the serving and log again | Each entry preserves the serving used at the time. Removing the shortcut keeps the history. |
| SUP-02 | Paste a list with duplicate products, log offline and undo | Blank servings are accepted, duplicates are skipped and undo removes only the last logged entry. Fluid totals stay unchanged. |
| SUP-03 | Add catalog with an existing alias, log across two dates and press minus | Existing shortcut and serving are preserved, and minus changes only the selected product and date. |
| SUP-04 | Set two reminder times, record a log and advance time | First reminder clears after logging. Second appears when due, and calendar export contains daily alerts. Verify import on iPhone. |
| PRO-01 | Log protein for one date and move to a second date | Totals reflect only the selected date. |
| WT-01 | Log several weights including same-date entries | Accurate trend/history and persistence. |
| BACK-01 | Export state, import into clean profile | All features and active session restored. |
| BACK-02 | Import invalid JSON or invalid nested state | Existing state preserved; clear error. |
| MIG-01 | Restore older running-only and v2/v3 backups | Old records preserved; new fields initialized. |
| PWA-01 | Online launch, install, airplane mode, reload/log | Offline shell and writes function; reconnect preserves state. |
| PWA-02 | Upgrade deployed version at same URL | Updated assets coherent; existing data retained. |
| PWA-03 | Check for updates and install an available release from Settings | Another open copy blocks explicit installation. After it closes, installation reloads the new shell and retains saved data. |
| UX-01 | iPhone portrait, keyboard, large text, touch and screen reader | No clipped controls; usable labels and focus. |
| NAV-01 | Open each of the six destinations on desktop and at 320 px, then scroll to the bottom | Every destination has a visible button and its screen is identified as current. Bottom controls remain reachable. |
| THEME-01 | Choose each theme in Settings, then reload offline | The palette changes immediately, the last theme persists, and fitness history remains accessible. |

## Release gate
Run static check, automated regression suite once available, and manual smoke checks. Record commit/version, browser/device, pass/fail and known issues. Export before upgrades; bump cache version and verify asset list. Confirm deployment is authorized. Do not equate successful syntax checks with functional correctness.
