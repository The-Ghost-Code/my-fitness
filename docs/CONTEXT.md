# Project context and decisions

The project began as a request for a simple free manual mileage tracker. The owner had Waterllama for hydration and found a recommended running app required payment. The solution evolved from a single HTML file to a PWA, then to a combined fitness dashboard.

- v1: manual mileage, monthly goal, history, progress and local storage; PWA packaging added.
- v2: running, water, workouts and weight in one dashboard. One standard cup is 8 US fluid ounces; glasses vary, so quick sizes and custom amounts are needed.
- v3: reusable routine templates, one-tap exercise selection, 34 built-ins, custom exercises, editable measurements, set tracking, and optional transfer of completed running miles. Demonstration links were discussed.
- v4: owner requested all proposed improvements except pictures/videos. Added timer, actual results/previous results, records, circuits and calendar; removed demonstration links.

Owner wants to move this into Codex and turn it into a good maintained app rather than repeatedly replacing standalone ZIPs. User is comfortable with VS Code, Git and QA workflows. Priorities: straightforward user experience, actual workout utility, extensible exercise list, reliable offline storage, and no subscription. Keep planning and implementation docs under `docs/`, agent instructions in root `AGENTS.md`.

The first GitHub Pages release adds an optional on-device username, keeps fitness history local, and uses backups for device-to-device transfer.

Open decisions include a broader visual redesign, navigation organization, framework, reminder notifications, exercise tracking granularity and edit-history UX. The roadmap is a proposal.
