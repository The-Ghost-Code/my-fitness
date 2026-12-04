# Architecture

Static HTML/CSS/JavaScript; no dependencies or build system. Root is the deployable site.

| File | Responsibility |
|---|---|
| index.html / app.css | App screens, navigation and responsive styling. |
| theme.js | Immediate palette selection and the device-local `my-fitness-theme` preference. |
| updates.js | Service worker registration, update checks and explicit installation from Settings. |
| tracker.js | Tracker navigation, running, water, weight, activity logging and goals. |
| storage.js | Local persistence, backup validation, legacy migration and recovery. |
| profile.js | Welcome screen, optional device-local username and service-worker registration. |
| timer.js | Standalone countdown using a local expiry timestamp. |
| reminders.js | Local reminder checks, workout reminder settings and iCalendar export. |
| supplements.js | Product shortcuts, list setup and local intake history. |
| supplement-catalog.js | Product names and label-based timing notes. |
| routines.js | Exercise library, routine builder, sessions, circuits, records, schedule, elapsed workout clock and post-set rest. Extends base normalize/render functions. |
| manifest.webmanifest | App identity, scope/start URL, standalone display, icon declarations. |
| sw.js | Versioned, scope-specific precache for the app shell. |
| icon-192.png / icon-512.png | App icons. |

## Persistence contract
`localStorage['miletracker-v1']` contains one JSON state object. Existing root keys: `runs`, `goals`, `annualGoals`, `water`, `waterGoal`, `workouts`, `workoutGoal`, `weights`, `routines`, `customExercises`, `activeRoutine`, `schedule`. Inspect code for exact nested shapes before editing; these keys are not a full schema. Dates are `YYYY-MM-DD` local calendar dates. IDs are strings. Builtins currently use `builtin-0` through `builtin-33` based on array order; never reorder/renumber existing IDs. Add new stable IDs deliberately.

Routine items contain exercise identity, name, sets, amount, unit and weight. Sessions clone templates and expand circuit rounds; track done counts and results by item/set; rest uses `restUntil` epoch milliseconds. Historical sessions may use targets as fallback for actual results. Calendar entries reference routine IDs and store names/dates. Keep historical snapshots independent of later edits.

Schema version 2 added optional workout fields `distanceMiles`, `runId`, and `scheduleId`, and optional `scheduleId` on an active workout. When logging a run with distance, `runId` links its workout and mileage records. A planned workout carries its calendar entry ID from start to completion. Unsupported versions and malformed records are rejected before storage is replaced. Unreadable stored data remains available for export until a confirmed restore. The username and quick timer use local keys `my-fitness-username` and `my-fitness-quick-timer`. Fitness backups transfer the data stored under `miletracker-v1`.

Schema version 3 adds optional `kind` on drink entries, `reminderTime` on plans, and `waterReminders` on the root state. Older entries without a kind count as plain water. Existing backups are normalized to the current version on load or restore. Missing reminder times leave checks off. Check times use the device's local clock. The workout clock reuses the session's existing start timestamp. The iCalendar export creates an independent alert in whichever calendar imports it.

Schema version 4 adds optional `supplementShortcuts` and `supplementLog` collections. Older backups receive empty collections. Each entry snapshots the name and serving with a local date and time, so edits and removals of shortcuts leave the history intact. Both collections stay on the current device and are included in fitness backups.

Schema version 5 adds optional daily `reminders` on supplement shortcuts and the `proteinLog` and `proteinGoal` fields. Past-day supplement entries may have an empty time. Reminders compare the number of times elapsed today with the number of entries logged today. Calendar export emits one generic daily alert per distinct time. Catalog entries are added to local state only on request.

## Proposed architecture, not implemented
Gradually extract pure modules for date/unit conversion, exercise catalog, domain models, derived metrics and UI rendering. Prefer simple vanilla JS until a clear need for a framework. Add migration fixtures for any future schema change and preserve the original storage key. Consider IndexedDB if storage requirements justify it.

## Offline and deployment
Relative paths support GitHub Pages repository subpaths. Service workers require localhost or HTTPS. Each worker precaches a versioned shell and serves it until a new worker activates after the old pages close, or the user installs an already-downloaded update from a single open copy. Bump the cache version and update the asset list when changing runtime files. Cache storage is separate from fitness state. Browser and installed app contexts may store separate data. Keep backups in case the browser or OS clears storage.
