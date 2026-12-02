# Proposed roadmap

## P0 — establish a trustworthy baseline
- [ ] Run static checks and audit existing workflows against PRODUCT.md.
- [ ] Set up automated browser smoke tests (propose Playwright or equivalent; test-only tooling, not a runtime dependency).
- [ ] Check all v4 flows on desktop, mobile viewport and a physical iPhone.
- [ ] Fix confirmed loss/duplication of data, import validation, active-session recovery and cache update issues first.
- [ ] Add migration fixtures from older formats and document state schema.

## P1 — make everyday use excellent
- [ ] Reduce taps for logging water, running and starting a saved routine.
- [ ] Improve mobile navigation, touch targets, accessibility and empty/error states.
- [ ] Improve workout mode with clear current exercise/set, next action, actual results, previous results and rest timer.
- [ ] Make routine editing and exercise search easy; improve history correction and calendar UX.
- [ ] Verify units, date boundaries and dashboard calculations.

## P2 — maintainability and release quality
- [ ] Extract tested domain modules incrementally; separate UI, state and persistence.
- [ ] Create stable exercise catalog IDs and safe expansion workflow.
- [ ] Add automated regression checks and a GitHub Pages deployment/release checklist.
- [ ] Improve backup recovery, version display and update UX.

## Later — discuss with owner
Optional charts, additional exercise types, better progression analytics, custom recurrence, optional reminders, data export formats and sync. Photos and videos deferred explicitly. Do not introduce cloud services or framework migrations without evaluating need and getting agreement.
