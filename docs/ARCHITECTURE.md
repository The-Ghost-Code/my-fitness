# Architecture

Static HTML/CSS/JavaScript; no dependencies or build system. Root is the deployable site.

| File | Responsibility |
|---|---|
| index.html / app.css | UI, responsive styles, running/water/weight/workout logs, goals and service-worker registration. |
| storage.js | Local persistence, backup validation, legacy migration and recovery. |
| profile.js | Optional device-local username. |
| routines.js | Built-in/custom exercise library, builder, saved routines, session/results, circuits, records, schedule, timer. Extends base normalize/render functions. |
| manifest.webmanifest | App identity, scope/start URL, standalone display, icon declarations. |
| sw.js | Versioned, scope-specific precache for the app shell. |
| icon-192.png / icon-512.png | App icons. |

## Persistence contract
`localStorage['miletracker-v1']` contains one JSON state object. Existing root keys: `runs`, `goals`, `annualGoals`, `water`, `waterGoal`, `workouts`, `workoutGoal`, `weights`, `routines`, `customExercises`, `activeRoutine`, `schedule`. Inspect code for exact nested shapes before editing; these keys are not a full schema. Dates are `YYYY-MM-DD` local calendar dates. IDs are strings. Builtins currently use `builtin-0` through `builtin-33` based on array order; never reorder/renumber existing IDs. Add new stable IDs deliberately.

Routine items contain exercise identity, name, sets, amount, unit and weight. Sessions clone templates and expand circuit rounds; track done counts and results by item/set; rest uses `restUntil` epoch milliseconds. Historical sessions may use targets as fallback for actual results. Calendar entries reference routine IDs and store names/dates. Keep historical snapshots independent of later edits.

Schema version 1 adds a root `schemaVersion` field. Unversioned backups use the same record layout and receive defaults for absent feature fields. Unsupported versions and malformed nested records are rejected before storage is replaced. If stored data cannot be opened, the app keeps the original contents available for export and waits for an explicit restore. The username lives in `my-fitness-username` and stays with the current device when restoring a fitness backup.

## Proposed architecture, not implemented
Gradually extract pure modules for date/unit conversion, exercise catalog, domain models, derived metrics and UI rendering. Prefer simple vanilla JS until a clear need for a framework. Add migration fixtures for any future schema change and preserve the original storage key. Consider IndexedDB if storage requirements justify it.

## Offline and deployment
Relative paths support GitHub Pages repository subpaths. Service workers require localhost or HTTPS. Each worker precaches a versioned shell and serves it until any new worker activates after the old pages close. Bump the cache version and update the asset list when changing runtime files. Cache storage is separate from fitness state. Browser and installed app contexts may store separate data. Keep backups in case the browser or OS clears storage.
