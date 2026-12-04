# My Fitness

A personal, installable fitness tracker for iPhone and desktop browsers. Log water and workouts, follow saved routines, and plan sessions on a calendar. The app works offline after its first successful online load.

## Install on iPhone

1. Open [My Fitness](https://the-ghost-code.github.io/my-fitness/) in Safari.
2. From Safari's Share menu, tap **Add to Home Screen**, turn on **Open as Web App** if offered, and tap **Add**.
3. Open My Fitness from the Home Screen while online. Then reopen it in Airplane Mode to confirm it works offline.
4. Enter a username on the welcome screen or continue without one. Return to the Home Screen app to use the same copy of your history.

## Update the Home Screen app

Open **Settings → App updates → Check for updates** while online. If an update is ready, tap **Install update**. If you have an older version without that button, open My Fitness while online, then quit it from the App Switcher and reopen it. Close any Safari tabs on My Fitness if the old version continues to appear. Keep the icon and the website data in place so your local history stays available.

## Use the app

- **Water** logs plain water with the quick buttons. Choose a drink to log sparkling water, coffee, tea or an energy drink. Each counts by volume toward the fluid goal, with a separate total for still and sparkling water.
- **Workouts** lets you record something you already did, such as a bike ride or run, or start a saved routine. An elapsed clock starts with the routine and resumes after reopening. Running distance entered while logging a run counts toward running progress.
- **Running** opens directly from the bottom navigation. Log distance and check mileage history and monthly or yearly goals.
- **Routines** holds reusable exercise plans. Create one or edit a starter. Choose **Plan** to open Calendar with that routine selected.
- **Calendar** shows planned and completed workouts. Pick a date, plan a routine, then start it from that date's list. Finishing that session marks the plan complete.
- **Timer** opens a countdown from any tracker screen. Tap 10 seconds, 30 seconds or one minute to start immediately, or enter your own minutes and seconds.
- **Settings → Color theme** offers Teal, Ocean, Plum, and Dark. The app applies your choice immediately and remembers it on this device.
- **Supplements** opens directly from the bottom navigation. Pick a date and tap **+** to log a product or **−** to remove its most recent entry on that date. The product library includes timing notes and label links. Add listed products at once, create a shortcut for a whole blend, or paste entries under **Manage shortcuts** using `Product name | Usual serving`. The **Protein** section totals grams from foods and shakes for the same date and supports an optional goal.

## Set reminders

- In **Settings → Daily drink reminders**, set a time to check for an empty drink log, a time to check progress against your fluid goal, or both. My Fitness checks today's local log while the app is open and when you return to it.
- In **Manage shortcuts**, edit a supplement to set up to two daily reminder times. Leave the times empty to turn them off. **Supplement reminders → Download daily calendar alerts** exports generic daily events for Apple Calendar, which repeat until you update or remove them in Calendar.
- In **Calendar**, choose a reminder time when planning a workout, or use **Set reminder** on an existing plan. For an iPhone alert with My Fitness closed, choose **Download calendar alert** from the reminder dialog and import the `.ics` file into Apple Calendar. If the downloaded file doesn't offer Calendar, open it as an attachment in Apple Mail. Calendar manages the imported alert separately, so edit or remove it there if the plan changes.

## Move your data to another device

Your username and data are stored in the browser or installed app on that device. You can enter the same username on your laptop and iPhone. Each installation keeps its own history.

1. On the old device, open **Settings → Export backup**.
2. Transfer the JSON file to the new device, for example with AirDrop or Files.
3. Launch the copy of My Fitness you plan to keep using. Open **Settings → Restore backup** and select the file.

Restore replaces the fitness history on the receiving device. Export that device's history first if you want to keep a separate copy. The profile username and quick timer remain on the original device. Keep backups outside the repository.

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
