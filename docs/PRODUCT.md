# Product requirements

## Vision
One personal fitness app replacing separate paid trackers. Fast enough to use mid-workout, pleasant enough to use daily. Primary platform iPhone home-screen PWA; desktop useful for development and editing routines.

## Core requirements and acceptance criteria

| Area | Expected behavior |
|---|---|
| Navigation | Water, Supplements, Running, Workouts, Calendar, and Routines are directly available from the bottom navigation. Weight is available in Settings. |
| Appearance | Choose a light color palette or Dark in Settings. Apply it immediately and remember it across offline launches on the same device. |
| Running | Log date and positive miles manually; multiple runs per day; edit or delete mistakes (edit may need implementation); monthly/yearly totals and configurable goals; history and progress visualization. |
| Water | One-tap plain water; custom volumes for still water, sparkling water, coffee, tea and energy drinks; fluid goal and separate water total; 8 US fl oz = one cup; browse dates and undo mistakes. |
| Supplements | Save whole products with an optional usual serving. Show a daily checklist, one-tap recording and correction, label timing notes, and up to two optional daily check-ins per product. |
| Protein | Track grams of protein from foods and shakes by local date, with label guidance and an optional user-entered goal. |
| Workouts | Log past activities such as a bike ride or run with minutes and optional distance; start or resume routines separately; count running distance once and show weekly progress. |
| Weight | Log dated pounds; view history and trends; correct mistakes. |
| Exercise library | Search/filter built-in exercises by category; add custom exercises; stable IDs; expandable definitions. No pictures/videos at present. |
| Routine builder | Create from scratch or customize a starter. Name, add exercises with one tap, reorder, configure sets/reps/weight/time/distance, save, edit, duplicate, delete and reuse. |
| Active workout | Start saved routine, log actual results set by set, resume after reload, finish or discard intentionally; show previous results. |
| Circuit | Repeat an ordered group for configurable rounds; track each set and round independently. |
| Timers | Count elapsed time when a routine workout starts. The standalone timer has custom minutes and seconds plus 10-second, 30-second and one-minute presets. The post-set countdown remains available. |
| Records | Derive from actual results; compare like exercise and unit; display heaviest weight and best amount clearly as independent records. |
| Calendar | Plan a saved routine by local date with optional weekly recurrence. Start it from the date's list, mark the plan complete on finish and show logged activities on their actual dates. |
| Reminders | Set an optional time per planned workout and daily times to check for an empty drink log and a fluid goal shortfall. Show reminders in the app. Export a planned workout as a calendar event with an alert. |
| Integration | Offer to add completed running distance once on finish; do not count walking/carries as running; no double counting. |
| Persistence | Keep history, goals, routines and active sessions locally; export/import; support older backups; reject malformed data without erasing existing state. |
| Local profile | The first launch opens a welcome screen with an optional username. Returning visits reopen the tracker. Change the username and transfer history from Settings. |
| PWA | Install from HTTPS, standalone appearance, offline after successful cache setup, reliable updates. |

See the QA plan for which requirements still need verification.

## Initial defaults
30 mi/month, 360 mi/year, 64 fl oz/day (8 cups), 4 workouts/week. Editable placeholders, not medical/training recommendations. User examples: deadlift, kettlebell swing, farmer carry, push-up, pull-up, plank, quarter-mile lap and sprint intervals. Support reps, load (lb), seconds/minutes, miles/meters/yards.

## Example routine (illustrative)
Full Body + Cardio: run 0.25 mi; deadlift 3×8; kettlebell swing 3×15; push-up 3×15; pull-up 3×5; farmer carry 3×40 yd; plank 3×45 sec; sprint 4×100 m. Targets must remain editable.

## Out of scope for now
Photos, videos, social features, paid subscriptions, GPS tracking, Apple Health integration, cloud sync, accounts, native App Store distribution. These are not permanently forbidden; discuss before adding. Never imply fitness goals are personalized medical advice.
