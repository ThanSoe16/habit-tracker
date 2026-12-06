# Capacitor mobile app

Paths and direct commands in this document are relative to `apps/habit-tracker/`.
Install workspace dependencies from the repository root.

Capacitor owns the iOS and Android Habit Tracker app. It uses the website's complete
route tree, page components, forms, navigation, fonts and styles. Habits (including
create/edit/delete), workout, mood, budget, media, wellbeing, Goals and account settings
are available in both builds. See [native-web-parity.md](./native-web-parity.md) for
the page audit and verification limits. Offline persistence covers habit progress,
timers, Goals and cached profile preferences; other cloud features require a connection.

## Build and run

Use pnpm with the checked-in lockfile and Node 22+. Capacitor core/CLI/platforms are pinned
to 8.6.3; Local Notifications is 8.3.1, App is 8.1.2, Network is 8.0.1,
Filesystem is 8.1.6 and Share is 8.0.3. The platform projects are checked
in under `ios/` and `android/`. Generated web assets and local SDK/signing files are ignored.

```sh
pnpm install --frozen-lockfile
pnpm mobile:sync
pnpm mobile:ios
pnpm mobile:android
```

`mobile:sync` builds the static native app and copies `native/mobile/out` into both platform
projects. `mobile:open:ios` and `mobile:open:android` open the respective IDE. iOS uses Swift
Package Manager. Install Xcode's matching iOS platform components and configure a development
team for real devices; Android needs Android Studio, its JDK and SDK 36. Configure release
signing, store metadata and final application identifiers before distribution.
The application identifier is `com.thansoe.habittracker.mobile`. The original generic
`com.habittracker.mobile` identifier was unavailable when registering it with Apple.
The Capacitor config, both iOS build configurations and Android application ID use the
same replacement. This is a new app identity; it does not erase or migrate any separately
installed copy with the old identifier.

Native launcher icons and launch screens use the existing artwork in `public/logo/512.png`.
Run `pnpm mobile:assets` to regenerate the opaque 1024px iOS icon, Android density/adaptive
icons and both platforms' launch images. `mobile:sync` runs this automatically. The native
sign-in screen also uses `public/logo/`. No separate mobile logo or asset dependency is used.

The existing `ios:init`, `ios:dev` and `ios:build` scripts still refer to **legacy Tauri iOS**.
Use `mobile:*` for mobile development. Keep the legacy files/scripts until Capacitor passes
the device checklist below, then retire the Tauri mobile entry points in a separate verified
cutover. Do not ship or maintain both iOS targets after that cutover. Tauri's desktop build
continues to use `build:native` and exports to `native/desktop/out`. All targets use the
same home view and navigation as the website.

Tauri and Capacitor have separate application sandboxes. Unsynced Tauri Goals data is not
copied automatically: sync it to the same account and verify it in Capacitor before retiring
the old mobile installation. Keep any pending local data until that comparison is complete.

## Static export and hosted services

`native/mobile/next.config.ts` enables `output: 'export'`, trailing slashes and unoptimized
images. `scripts/native-routes.mjs` generates bridges to all website pages and layouts;
there is no separate mobile screen implementation. The main `next.config.ts` still runs
Serwist and supports server routes. Bundled screens open without a Next server or service
worker. Use `pnpm dev:mobile` at `http://127.0.0.1:1421` to preview the mobile build.
Device notifications and system sharing require the installed app.

The scripts load repository environment files. Supply the existing
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at build time. Only
these public values belong in the bundle. The approved Supabase browser client, persisted
session and account-bound service client are reused. No additional authentication/token
store, database migration, hosted data change or service-role client was introduced.

These existing features stay hosted:

- `/api/push/subscribe`, `/api/push/send`, `/api/push/snooze` and
  `/api/push/process-reminders`: browser subscriptions, server push and its scheduled job.
- The web app's dynamic `/managements/[id]` and `/managements/[id]/edit` URL shapes.
  Native uses `/managements/detail?id=...` and `/managements/edit?id=...` to display the
  same detail and edit components. Unknown dynamic routes fail the build until adapted.
- Email/OAuth callbacks in the web authentication flow. The mobile slice uses the existing
  email/password form; deep-link OAuth, magic links and registration callbacks are not yet
  mobile flows.

PDF, PNG and budget-backup exports download in the website and open the iOS/Android
system share sheet in the mobile app. Temporary export files use the private cache and
are removed after sharing or cancellation. Camera and microphone declarations are
included in both mobile projects; permissions are still requested by the shared media UI.

No API base URL is required by this mobile slice: habit access goes directly to Supabase,
and reminder delivery uses the device. Native logout skips browser-push cleanup. If a
future mobile feature calls a hosted Next endpoint, supply an explicit HTTPS origin (for
example a new `NEXT_PUBLIC_API_BASE_URL`), construct absolute URLs and configure that
endpoint's authentication/CORS for the Capacitor origins. Relative `/api/*` requests would
otherwise hit the bundled app origin. Never put a hosted `server.url` in release Capacitor
configuration to work around missing assets.

## Offline ownership and conflict policy

Capacitor application data uses one IndexedDB database, `habit-tracker-device`, and one
`state` object store. It holds the habit snapshot/outbox, timestamp-based timers and Goals
snapshots. This avoids a second mobile SQLite plugin; Tauri's existing SQLite backend is
preserved for desktop. Existing Supabase session persistence and the last-account marker
continue to use the established browser storage. No legacy/unassigned snapshot is imported.

Habits/outboxes use `mobile-habits:<account-id>`. Timers use
`habit-timer:<account-id>:<habit-id>:<local-date>`. Data is validated on hydration, and editing
is blocked on unreadable/unsupported data without deleting it. Account changes clear memory
and cancel stale hydrations/responses before loading the next partition. Only the last
signed-in account can reopen offline. Signing out clears that marker, hides account data
and cancels managed reminders; retained local records are only loaded when that same
account is selected again. Nothing is automatically assigned or uploaded to another account.

Open online once to populate the habit cache. Offline completion, undo, saved timer progress
and per-habit reminder edits update the snapshot and append an explicit operation in the
same persisted record. A successful device save waits for the IndexedDB transaction to
commit. A failed device save is visibly different from a pending/failed cloud sync and has
a separate retry action. Device storage can still be cleared by uninstalling the app,
clearing its data, or OS storage management; it is not a backup.

On open, resume, focus, reconnect and periodic foreground refresh, the queue retries through
the existing signed-in Supabase session. No background sync service is claimed. Each patch
has an immutable token so an older acknowledgement cannot erase newer edits. Writes are
idempotent date/field assignments, making replay after an interrupted acknowledgement safe.

Capacitor's Network plugin supplies native connection status and reconnect events; browser
previews use browser connectivity events. A connected network still does not prove Supabase
is reachable, so server failures retain the queue and show a retry state.

- For the same habit/date, queued local completion intent wins at the time it syncs,
  including explicit undo. That date's completion object (notes/count/time included) is
  treated as one value. This is intentional local intent priority, not device-clock LWW.
- Other dates and cloud metadata are preserved. A queued reminder-time edit wins for that
  field; the device-wide reminder toggle is local to this account on this device.
- JSON history updates use compare-and-swap against the last read history and retry up to
  three conflicts. Updates touch only history/streak or reminder time, with the authenticated
  account filter. Existing database ownership/RLS remains authoritative.
- A remotely deleted/unavailable habit is never recreated. Its intent remains queued and
  sync shows failure. Retry, or review and explicitly confirm discarding that habit's local
  queue to continue. Discard does not delete cloud data.

The existing web writer still has its established write behavior. A web write that arrives
_after_ mobile's successful conditional write can overwrite it; a client-only change cannot
make all legacy writers transactional. Resolving that globally would require a coordinated
database/write-path change, outside this no-migration foundation.

## Device reminders

Allow notifications from the mobile status panel. A denial is shown with device-settings
instructions; startup never prompts. Per-habit reminder times use local wall time and the
existing recurrence/start/end rules. Completed dates are excluded. Save/clear the time to
update/cancel that habit's reminder, or use the account's device reminder switch. A bundled
WAV and Android notification icon are included. Web ringtone preferences continue to control
foreground timer sound; native reminders use their own notification sound/channel.

Reconciliation compares managed pending notifications on startup, resume/focus, foreground
refresh and every relevant snapshot/setting change. It preserves notifications owned by
other features and cancels stale account/habit notifications. The planner creates the
nearest **60 occurrences within 30 days**, leaving room under iOS's 64 pending limit. The
UI shows the actual count and last scheduled time. Open regularly to extend the schedule;
many reminders can fill that capacity sooner than 30 days. Cloud changes made while this
device is closed are learned the next time it syncs. Reopen after time-zone/DST changes so
the absolute pending dates can be recalculated for the new local zone.

Delivery itself needs neither an open app nor a reachable server after scheduling. Delivery
is not guaranteed like a built-in alarm: notification permissions/channels, Focus/DND,
battery restrictions, Doze, reboot behavior, force-stop and OEM policy can delay or suppress
it. Android 13+ needs notification permission. On Android 12+, precise scheduling also needs
exact-alarm access; the plugin declares `SCHEDULE_EXACT_ALARM`. The panel offers its settings
screen. When access is absent, notifications explicitly request inexact scheduling instead
of repeatedly opening permission settings. Revoking exact-alarm access can delete pending
exact alarms and restart the app; reopening reconciles them. Doze's allow-while-idle quota
can throttle closely spaced reminders. No `USE_EXACT_ALARM` declaration or alarm-app delivery
promise is made. See [Capacitor Local Notifications](https://capacitorjs.com/docs/apis/local-notifications).

Browser push and browser foreground reminders remain for the web/PWA. The native shell
does not mount those providers or subscribe this installation to server push, avoiding
duplicate delivery on the same native installation. A separate browser subscribed to the
same account can still receive its own reminder.

## Timers

Both the web habit timer and mobile timer now persist per-account/per-habit/per-date sessions
in IndexedDB. Running sessions store a timestamp and base seconds; paused sessions store
accumulated seconds. The UI's interval only redraws elapsed/remaining time. Countdown clamps
at zero; count-up continues past the goal. Navigation, panel closure and app termination
do not pause a running timer. Pause explicitly, or save progress to pause and write a habit
completion. Reset starts a fresh alert cycle. A changed goal/direction initializes from
the habit's saved progress instead of applying an incompatible old session.

The completion latch is persisted before foreground sound, preventing replay on reopening.
There is no separate timer-expiry OS notification in this first slice; a timer recovers its
elapsed time when reopened. Browser audio still needs a user gesture and may be suppressed
after process restart. Timers do not automatically mark a habit complete or sync their live
seconds; use Save progress. Device clock changes affect timestamp-based elapsed time.

## Verification and remaining device checks

Run the focused regression suite with `pnpm test:mobile`. It uses the existing Node
TypeScript loader and synthetic data; it does not access hosted Supabase or prove RLS.

Before retiring Tauri iOS or distributing either mobile app, verify on real iOS and Android:

1. Sign in, download today's habits, disable connectivity, complete/undo and save timer
   progress, kill/reopen, then reconnect. Confirm the queue drains to the same account.
2. Edit a different date/cloud field while offline; verify merge. Edit the same date;
   verify the documented local-intent policy. Delete the cloud habit; verify recovery.
3. Switch accounts/logout during sync and timer hydration. Confirm no other account's
   cached records, pending writes or reminders appear.
4. Deny/allow notifications; change exact-alarm access and Android channel settings.
   Schedule near-future reminders, background/close the app, then test locked screen,
   reboot, DND, battery saver, force-stop, time-zone changes and the scheduling cap.
5. Run/pause/resume/reset both timer directions across navigation and process death.
   Confirm no duplicate foreground completion sound and verify count/time persistence.
6. Check keyboard/focus, long habit names, safe areas, small screens and launcher icon masks; finish
   signing, privacy/store declarations and release-build checks.

Local verification results are recorded in `docs/mobile-verification.md`.
