# My Fitness PWA

Upload all seven files to the root of a GitHub Pages repository. Enable Pages from main / root. Open the HTTPS URL in Safari on iPhone, Share > Add to Home Screen > Open as Web App. Launch online once before using offline.

If upgrading Mile Tracker, use the same hosted URL and browser/app storage to retain data; export a backup first. The storage key is unchanged and old backups are accepted. No account or server database. Export regularly; clearing site data can erase entries. No cross-device sync or automatic Apple Health integration.

Defaults: 30 miles/month, 360/year, 64 fl oz/day, 4 workouts/week. All goals adjustable. 8 US fl oz = 1 cup. Runs are not automatically counted as workouts.

Local testing: python -m http.server 8000 from this folder, open http://localhost:8000. Service workers require HTTPS or localhost.

Version 4: circuit rounds, configurable automatic rest countdown, actual set results, previous session results, personal records, monthly calendar with optional eight-week weekly repetition. No pictures or video links. Rest timer resumes from timestamp; no background notifications. Older sessions use saved targets as results. Records show best weight and best amount independently. Export before upgrading.
