# My Fitness

A personal, installable fitness tracker for iPhone and desktop browsers. Log running, water, workouts and weight, or use saved routines, circuits, the rest timer, records and scheduling. The app works offline after its first successful online load. The optional username personalizes the app on your device.

## Install on iPhone

1. Open [My Fitness](https://the-ghost-code.github.io/my-fitness/) in Safari.
2. From Safari's Share menu, tap **Add to Home Screen**, turn on **Open as Web App** if offered, and tap **Add**.
3. Open My Fitness from the Home Screen while online. Then reopen it in Airplane Mode to confirm it works offline.
4. Tap **Set username** if you want to personalize the header. Start logging from the Home Screen app so you can return to the same copy of your history.

Fitness history and the username are stored in the browser or installed app on that device. Browser contexts and devices can have separate storage. To move your fitness history, use **Export backup** in the old app and **Restore backup** in the new copy. Keep backups outside the repository.

## Start developing
Run `python -m http.server 8000` from the project and open `http://localhost:8000`. Run `python scripts/check.py` for static checks (Python 3 and Node.js).

For repeatable browser checks, run `npm ci`, `npx playwright install chromium webkit`, then `npm test`. The test server serves the app at a repository subpath on a separate loopback port. The hosted app runs directly from its static files.

## Documentation
- [AGENTS.md](AGENTS.md): persistent coding-agent instructions.
- [Product requirements](docs/PRODUCT.md): intent, features and acceptance criteria.
- [Architecture](docs/ARCHITECTURE.md): files, data, PWA and migration constraints.
- [QA plan](docs/QA.md): regression and release checks.
- [Roadmap](docs/ROADMAP.md): proposed development sequence.
- [Context](docs/CONTEXT.md): conversation decisions and owner preferences.
- [Original v4 README](docs/V4-ORIGINAL-README.md): historical implementation notes.

## Git and hosting
GitHub Pages serves the static files from `main` at `/ (root)`. Review changes and run the [release checks](docs/QA.md) before pushing. Bump the service worker cache version when runtime files change.
