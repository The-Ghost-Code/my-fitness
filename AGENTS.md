# My Fitness — Codex instructions

## Mission
Build a genuinely useful, simple, mobile-first personal fitness PWA owned by the user. Prioritize quick manual logging and reusable workouts over social features, subscriptions, or elaborate infrastructure. Read `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/QA.md`, and `docs/ROADMAP.md` before substantial changes.

## Working rules
- Start by inspecting the existing implementation; this is a working prototype, not a greenfield project. Preserve existing features and user data. Do not rewrite the entire app without discussing the tradeoffs.
- Keep the app free to run on static HTTPS hosting (GitHub Pages), usable offline after first online load, with no account, backend, API keys, or paid services unless the owner approves a change.
- No exercise images or videos for now. Do not add external tracking or analytics.
- Optimize for iPhone touch use: clear labels, large tap targets, minimal steps, accessible contrast, responsive layout, usable keyboard/input behavior and safe-area spacing.
- Keep exercise definitions, routine templates and actual completed sessions separate. Never mutate history when editing a template. Preserve stable exercise IDs, especially existing positional builtin IDs.
- Preserve `miletracker-v1` storage and old backup compatibility; introduce explicit schema versioning and migrations before changing persisted structures. Validate imported data; never silently reset corrupt data. Do not log personal data to external services.
- Dates must use local calendar dates, not UTC slicing. Store water in US fluid ounces (8 fl oz = 1 cup), running in miles and weight in pounds. Convert other units explicitly.
- Keep the service worker cache version and asset list correct for each release; verify offline and upgrade paths. Use relative URLs for GitHub Pages subpaths.
- Make small reviewable changes. Add regression tests for behavior changed, run relevant checks, report what passed and what was not tested. Update docs when behavior changes. Never claim a physical iPhone test happened unless it did.
- Do not deploy, push, delete user data, or add dependencies/services with cost or privacy implications without permission. Do not commit real fitness backups.

## Development
Run `python -m http.server 8000` from repository root and open `http://localhost:8000`. Run `python scripts/check.py` for baseline static checks (requires Node). Follow `docs/QA.md` for manual checks. No build step today. Use the roadmap to select one scoped task at a time; ask the owner about product decisions that materially affect behavior.

## First task
Audit v4 against the acceptance criteria, establish repeatable browser tests, and fix confirmed data-loss or core-flow bugs before adding new features. Report findings, files touched, tests and remaining risks.
