# Product requirements

## Vision
One personal fitness app replacing separate paid trackers. Fast enough to use mid-workout, pleasant enough to use daily. Primary platform iPhone home-screen PWA; desktop useful for development and editing routines.

## Core requirements and acceptance criteria

| Area | Expected behavior |
|---|---|
| Running | Log date and positive miles manually; multiple runs per day; edit or delete mistakes (edit may need implementation); monthly/yearly totals and configurable goals; history and progress visualization. |
| Water | One-tap common glass/bottle sizes; 8 US fl oz = one cup; custom amount; daily goal; show ounces and cup equivalents; browse dates and undo mistakes. |
| Workouts | Manual session logging and weekly goal; saved routines and completed sessions remain independent. |
| Weight | Log dated pounds; view history and trends; correct mistakes. |
| Exercise library | Search/filter built-in exercises by category; add custom exercises; stable IDs; expandable definitions. No pictures/videos at present. |
| Routine builder | Name, add exercises with one tap, reorder, configure sets/reps/weight/time/distance, save, edit, duplicate, delete and reuse. |
| Active workout | Start saved routine, log actual results set by set, resume after reload, finish or discard intentionally; show previous results. |
| Circuit | Repeat an ordered group for configurable rounds; track each set and round independently. |
| Rest | Configurable countdown after sets; skip/restart; use timestamps so elapsed time is correct after suspension. No background notification guarantee. |
| Records | Derive from actual results; compare like exercise and unit; display heaviest weight and best amount clearly as independent records. |
| Calendar | Schedule saved routine by local date, optional weekly recurrence, view completed workouts and launch planned routine. |
| Integration | Offer to add completed running distance once on finish; do not count walking/carries as running; no double counting. |
| Persistence | Keep history, goals, routines and active sessions locally; export/import; support older backups; reject malformed data without erasing existing state. |
| Local profile | Optional username personalizes the header and persists on the current device. Fitness history remains available on that device across app launches. |
| PWA | Install from HTTPS, standalone appearance, offline after successful cache setup, reliable updates. |

See the QA plan for which requirements still need verification.

## Initial defaults
30 mi/month, 360 mi/year, 64 fl oz/day (8 cups), 4 workouts/week. Editable placeholders, not medical/training recommendations. User examples: deadlift, kettlebell swing, farmer carry, push-up, pull-up, plank, quarter-mile lap and sprint intervals. Support reps, load (lb), seconds/minutes, miles/meters/yards.

## Example routine (illustrative)
Full Body + Cardio: run 0.25 mi; deadlift 3×8; kettlebell swing 3×15; push-up 3×15; pull-up 3×5; farmer carry 3×40 yd; plank 3×45 sec; sprint 4×100 m. Targets must remain editable.

## Out of scope for now
Photos, videos, social features, paid subscriptions, GPS tracking, Apple Health integration, cloud sync, accounts, native App Store distribution. These are not permanently forbidden; discuss before adding. Never imply fitness goals are personalized medical advice.
