# Catholic Liturgical Calendar — Meta Ray-Ban Display

An offline-first, dependency-free web app for the national US Latin Church calendar.
This release includes complete civil-year data for 2026–2030 and a 2027 phone
calendar. No server beyond static HTTPS hosting, no tracking scripts, and no runtime
network APIs or font CDNs. The static host may retain ordinary HTTP access logs.

## Quick start

Install Node.js 20 or newer, Git, and optionally GitHub CLI. Windows users can run the
following commands in Git Bash; macOS/Linux users can use their terminal.

From the directory containing the downloaded ZIP:

```bash
unzip catholic-liturgical-calendar-v1.1.zip
cd catholic-calendar
node --version
npm run build -- --year 2026
npm run ics
npm test
npm run test:runtime
npm run test:cache
npm run test:http
npm start
```

Open http://127.0.0.1:4173/ in Chrome. No `npm install` is required.
The build is your static deployment; the source and generated files are committed
together. The local server listens on localhost only. Version 1.1 also fixes the
Windows localhost root-path check that could cause HTTP 403.

## Controls and display

- Today: local date, celebration, rank, season, color and any obligation.
- Upcoming: seven notable days **after** today, with days remaining.
- This week: current Sunday–Saturday civil week.
- Left/right move focus between the three labeled navigation buttons.
- Enter selects the focused view. Clicks work on desktop; Tab is still usable.
- Up/down scroll the current view when needed. The top and bottom stay visible.
- Escape on desktop reverses a recorded view change; Meta's native Back action uses
  browser history. The host allows only five history entries.
- The last selected view is stored in localStorage when allowed.
- The displayed date refreshes when the visible page becomes active or crosses
  midnight while foregrounded. No always-running background timer is required.

## Official Meta simulator, before deploying

Install [Meta Ray-Ban Display Simulator](https://chromewebstore.google.com/detail/meta-ray-ban-display-simu/jpjlmmodokemlepklkdbimceggpbjcll)
from the Chrome Web Store. Open the local preview, click the extension icon to
toggle the simulator, and choose Web Apps mode if offered.

Check 600×600 layout, bright and dark surroundings, visible focused controls,
all three views, D-pad arrows/Select, scroll access to all seven rows, and native
Back on device. The extension generates keyboard events; unlike native spatial
navigation in the glasses, the extension alone does not move focus. This app
implements explicit directional handling and suppresses duplicate activation.

Check Chrome DevTools > Application > Service Workers and wait for "Offline ready."
Then set Network > Offline and reload, leaving the service worker enabled. Open all
three screens. In Application > Cache Storage verify five hashed, compact year files exist. Disable
offline mode and confirm recovery. If a worker update is waiting, close every page
for this app and reopen it. Removing the site data deletes its offline cache.

## Free GitHub Pages deployment

Create a GitHub account if necessary and install GitHub CLI from https://cli.github.com/.
Run these commands **in the catholic-calendar directory**, after validating the app:

```bash
git init -b main
git add .
git commit -m "Build offline US liturgical calendar"
gh auth login
gh repo create catholic-liturgical-calendar --public --source=. --remote=origin --push
```

Follow the login prompts. If Git asks for an identity, configure it using your
actual name and GitHub-associated email, then retry the commit. A repository
named catholic-liturgical-calendar must not already exist in the account.
If you prefer the web interface, create an empty public repository, copy its
HTTPS clone URL and use `git remote add origin` with that URL, then
`git push -u origin main`.

Open your repository:

```bash
gh repo view --web
```

On GitHub, choose **Settings → Pages → Build and deployment**. Set Source to
**Deploy from a branch**, branch **main**, folder **/ (root)**, then Save.
Enable **Enforce HTTPS** when available. Wait for Pages to publish. The
included empty .nojekyll file is important: it publishes .well-known unchanged.
The Pages settings page displays the authoritative launch URL. You can also
print the expected project URL without guessing your username:

```bash
gh repo view --json owner,name --jq '"https://" + .owner.login + ".github.io/" + .name + "/"'
```

Open the HTTPS URL on a desktop, verify the browser console has no errors, then
confirm that the manifest at .well-known/meta-wearables-manifest.json and the
compact year JSON files under runtime/ are accessible relative to that URL. Always use the
trailing slash on the launch URL. No domain purchase is necessary.

## Add to glasses

Update glasses software and the Meta AI phone app. Meta's current consumer help
says sideloading by URL requires age 18+ and glasses software v131 or later;
Developer Mode is no longer necessary for an ordinary URL shortcut on supported
versions. The app needs no camera, microphone, motion or location permissions.

1. Open the Meta AI mobile app, then Menu → Device settings.
2. Open Apps → Manage, scroll down, choose Add a shortcut.
3. Enter the HTTPS project URL; follow the prompts.
4. Open Liturgical Calendar from the glasses app grid.

The live developer MCP also documented a developer-mode route: App Settings →
Apps → Web Apps → Connect Web App → enter HTTPS URL → Save. Older app versions
may label menus differently; use whichever route is present. The simulator's
View on Glasses QR option is an alternative for a publicly reachable HTTPS URL.

Launch while online the first time. Wait until "Offline ready" appears, verify
the three screens and reopen once. Then disconnect the glasses/phone's internet,
but keep whatever phone-to-glasses link is needed for normal device operation,
and test a cold launch. Return online for updates. If the device removes your
cache, an online reinstall is required. The first screen loads only its required packed year; five-year offline caching
begins after initial content renders. Keep the app online until "Offline ready"
appears. A cached launch requires no network when all assets remain available.

This is a personal URL-sideloaded app, not a Meta-reviewed Explore listing.

## Yearly regeneration and config

The current release was built with 2026 as the start year (2026–2030).
To generate five years starting with the machine's local current year:

```bash
npm run build
npm run ics -- --year "$(node -p 'new Date().getFullYear()')"
npm test
git add .
git commit -m "Regenerate liturgical calendar"
git push
```

To pin a specific starting year, run `npm run build -- --year 2027`. The build
removes old year JSON files outside the new window, updates data/index.json and
generates the inline index.html, hashed runtime/ JSON and lazy JS chunks,
and a versioned service worker if anything changes. Edit app.js, styles.css,
input.js, lists.js, offline.js, runtime-data.js or scripts/index-template.html
rather than editing generated index.html directly. Older hashed assets remain
for clients using a previous release; they are not in the new precache. You can still
generate 2027 ICS using `npm run ics` as long as the data window includes 2027.
The ICS generator supports `npm run ics -- --year YYYY` for other installed years.
The tests require the 2027 ICS if the window contains 2027; otherwise build the
first year's ICS before testing.

Edit config.js before regenerating. In particular, confirm Ascension with your
diocese. Texas ordinarily celebrates it on the seventh Sunday of Easter, which
is the default. Set ascensionOnSunday to false for a Thursday province. The
national obligation and penance settings should only be changed when valid local
church law warrants it. The national rules are tested; if you deliberately change
a rule, review the corresponding assertions rather than blindly bypassing tests.

Review USCCB calendar updates annually and maintain scripts/fixed-calendar.mjs.
Optional memorials: the first allowed optional celebration is shown as the
primary choice on unrestricted days; competing options are a short note, not
a complete selectable list. On the privileged weekdays of Lent, Dec 17–24,
and the Christmas octave, the season remains primary and permitted saint
commemorations appear in the note. Saturday BVM is noted on eligible weekdays.
Rank schema lacks "Sunday", "Triduum", or "Commemoration", so the machine rank
Weekday is used for special days without one of the five requested ranks,
and the UI labels them Sunday observance / Triduum observance / Special
observance where appropriate. Easter octave days are celebrated as solemnities.

## Import the 2027 reminders

The included `liturgical-2027.ics` contains one all-day observance on a date that is
a solemnity, Mass obligation (including Sundays), or Ash Wednesday/Good Friday,
plus separate all-day season-start events. All-day dates are DATE values with
exclusive DTEND next day. Alarms on obligatory days and the two fast days trigger
six hours before midnight (18:00 previous evening) in the calendar client's
configured zone, using RFC 5545 relative duration. No alert is generated on
abrogated holy days or ordinary Fridays of Lent. Import once into a dedicated
calendar to avoid duplicate entries on reimport.

**iPhone:** Try sending the ICS attachment to yourself, open it in the built-in Mail
app, and choose Add All if iOS presents that action. Direct multi-event import
UI differs by iOS version and was not verified. The more reliable documented
Apple route is Calendar on a Mac: create a dedicated iCloud calendar, use File →
Import, select the ICS, and select that calendar. Enable Calendar under iCloud
settings on iPhone to sync. Alternatively use the Google Calendar import below
and add your Google calendar account on iPhone.

**Android / Google Calendar:** On a desktop computer open calendar.google.com.
Create a separate calendar under Settings → Add calendar → Create new calendar.
Go to Settings → Import & export → Select file from your computer; choose the
ICS, choose your dedicated calendar, and Import. Enable that calendar in the
Google Calendar Android app. Google documents computer import rather than
native phone-file import.

After importing, open an upcoming event such as 2027-02-10 (Ash Wednesday) and
verify that an alert is scheduled for 6 PM the evening before. Some calendar
clients ignore or replace imported VALARMs; if so, add the appropriate
notification in that client and test a future sample event. An imported ICS
file is static, not a live subscription. Remove the old dedicated calendar
before reimporting a regenerated one.

## Calendar computation and validation

- Anonymous Gregorian computus for Easter; all movable dates derive from it.
- Sunday Epiphany and Corpus Christi; configurable Ascension.
- Transferred Saint Joseph / Annunciation / Immaculate Conception rules, liturgical
  precedence, Christmas Holy Family rule, and Baptism Monday exception.
- Canon 1246 US holy days and Saturday/Monday abrogation. The Holy See Jan 2025
  clarification confirms no obligation transfers when Immaculate Conception
  falls on Sunday. Hawaii/particular diocesan calendars are not covered.
- Canon 1251 exempts a Lenten Friday solemnity from abstinence, including
  Saint Joseph on Fri Mar 19, 2027. Ash Wednesday and Good Friday are separate.
- Date handling uses local device fields for today and UTC solely for civil-date
  math. It does not convert a UTC timestamp to today.
- The tests cover known 2026/27 dates, 1,826 generated dates, exact national
  obligation sets, penitential days, transfer and config rules, DST, leap years
  and RFC 5545 structure.
- USCCB 2026–28 calendars were consulted. Later generated years are computed
  projections; future changes in the calendar, local solemnities and dispensations
  need review before reliance. The calendar uses the Latin Rite national rules,
  not a judgment of personal applicability. Consult the diocese/parish regarding
  local obligations, exemptions and dispensations. No health or dietary advice.

## Sources and platform limitations

- Meta developer documentation: https://wearables.developer.meta.com/docs/develop/webapps/
- Input: https://wearables.developer.meta.com/docs/develop/webapps/build/input-and-navigation/
- Offline: https://wearables.developer.meta.com/docs/develop/webapps/build/storage-and-offline-support/
- Official toolkit: https://github.com/meta/meta-wearables-webapp
- Live MCP queried: https://mcp.developer.meta.com/wearables
- Meta consumer instructions: https://www.meta.com/help/ai-glasses/1472020155098207/
- Meta Acceptable Use Policy: https://wearables.developer.meta.com/acceptable-use-policy
- USCCB annual calendar index: https://www.usccb.org/committees/divine-worship/liturgical-calendar
- USCCB 2026: https://www.usccb.org/resources/2026cal.pdf
- USCCB 2027: https://www.usccb.org/resources/2027cal.pdf
- USCCB 2028: https://www.usccb.org/resources/2028cal.pdf
- US Proper Calendar: https://www.usccb.org/prayer-and-worship/liturgical-year-and-calendar/proper-calendar
- Canon 1246 US norm: https://www.usccb.org/beliefs-and-teachings/what-we-believe/canon-law/complementary-norms/canon-1246
- Transferred holy days (Jan 2025 clarification): https://www.usccb.org/resources/newsletter-2025-02.pdf
- Canon 1251: https://press.vatican.va/archive/cod-iuris-canonici/eng/documents/cic_lib4-cann1244-1253_en.html
- USCCB penance: https://www.usccb.org/prayer-and-worship/liturgical-year-and-calendar/lent/catholic-information-on-lenten-fast-and-abstinence
- RFC 5545: https://www.rfc-editor.org/rfc/rfc5545
- GitHub Pages publishing source: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Google calendar import: https://support.google.com/calendar/answer/37118
- Apple Mac calendar import: https://support.apple.com/guide/calendar/icl1023/mac

Meta's direct documentation and binding policy returned a login wall. Its public
MCP provided current display, navigation, storage, manifest, setup, test and
acceptable-use guidance. Meta recommends Noto Sans; use the installed copy
when present, with system sans-serif as a local fallback. The app does not
use the React-based starter toolkit because this implementation is explicitly
vanilla JS. Platform-specific CORS exemptions, exact background execution
limits and push-notification availability could not be verified. No such
capability is required. The offline cache is not guaranteed against eviction.
First visit must be online. Real glasses and imported phone alerts require
your device tests.

## Version 1.1 performance and validation

See PERFORMANCE.md for measured payload sizes, methodology, limitations and the
real-glasses checklist. No animation or render loop is used: this is a static,
event-driven calendar, so rendering at 30 fps continuously would waste power and
CPU. Held D-pad arrow updates are limited to 30 per second; separate intentional
presses remain immediate. Navigation and scrolling have no animation.

The default cold Today route has two critical HTTP requests (inline shell and
compact current-year JSON), excluding browser/platform-level requests. Saved
list views load the extra lazy route chunk and may need an adjacent year.
Offline registration and serial cache warming occur only after initial content.
Indexed canonical rows in data/ are retained for testing and ICS generation;
the runtime reads only the content-addressed packed rows in runtime/.
The local server compresses responses with Brotli or gzip and gives hashed
assets one-year immutable HTTP cache headers. GitHub Pages controls its own
HTTP headers, so these exact headers and compression are not guaranteed there.

Run the built-in validation:

```bash
npm test
npm run test:runtime
npm run test:cache
npm run test:http
# Optional DOM emulator (development only):
npm install --no-save --package-lock=false happy-dom@20.0.11
npm run test:dom
# Optional real Chromium benchmark (development only):
npm install --no-save --package-lock=false playwright
npx playwright install chromium
npm run test:performance
```

The DOM test uses a fixed February 10, 2027 local clock, so the generated window
must include 2027. The HTTP test starts a temporary local server on port 4179;
the browser benchmark uses port 4178. See test-output.txt for completed
checks. The browser benchmark approximates 600×600, 500 Kbps / 150 ms and 4×
desktop CPU slowdown; it measures first content paint, content-ready timing,
critical transfer, long tasks, input-to-next-rAF latency and offline reload.
It does not emulate the actual hard 30 Hz display or measure real hardware FPS.
In this build environment, Chromium could not launch. Actual throttled browser
results and glasses jank measurements are still pending. No performance grade
or startup time after this upgrade is claimed.

### Update an existing deployment

Extract the version 1.1 archive into a temporary directory, then copy the
contents of its catholic-calendar folder into your existing project directory,
including hidden files, replacing the older source/generated files. Preserve
your existing .git directory and local config.js changes; if you customize the
config, rebuild and regenerate the ICS before committing.

```bash
npm run build -- --year 2026
npm run ics
npm test
npm run test:runtime
npm run test:cache
npm run test:http
git add .
git commit -m "Optimize MRBD startup and D-pad input"
git push
```

Keep your existing GitHub Pages URL. Once Pages has finished deploying, open
online. A previous service worker can continue controlling an open view until
all its clients close; if necessary close the app (and any other open tabs for
the same scope), reopen online, and wait for "Offline ready" before testing
offline.
