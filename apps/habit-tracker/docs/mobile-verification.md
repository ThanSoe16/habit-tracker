# Mobile foundation verification — 28 November 2026

Paths and direct commands in this document are relative to `apps/habit-tracker/`.
Install workspace dependencies from the repository root.

Environment: pnpm 10.7.1, Node 26.8.2, Next.js 16.1.6, Capacitor 8.6.3, Local Notifications
8.3.1, App 8.1.2 and Network 8.0.1. All account/habit fixtures in automated checks are synthetic. No database
migration, hosted data write or live account test was performed.

| Check                                                                       | Result                                                                                                                                                                                           |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm test:mobile`                                                          | 31 passed: timestamp calculations, completion latch, reminder planning/reconciliation, durable outbox/reopening, sync conflicts/retry, account changes, invalid storage and device-save recovery |
| `pnpm test:native`                                                          | 16 passed, including preserved Goals/SQLite/queue and launcher behavior; localhost tests required sandbox escalation                                                                             |
| `pnpm test:data-access`                                                     | 27 passed                                                                                                                                                                                        |
| `pnpm test:settings`                                                        | 8 passed                                                                                                                                                                                         |
| `pnpm test:performance`                                                     | 22 passed, including account isolation and lazy store lifecycle                                                                                                                                  |
| ESLint on changed TypeScript/React files                                    | Passed                                                                                                                                                                                           |
| `pnpm exec tsc --noEmit --incremental false`                                | Passed after moving obsolete generated `.next/dev/types` into a temporary backup; they referenced a removed `/today` source route                                                                |
| `pnpm exec tsc --project native/tsconfig.json --noEmit --incremental false` | Passed                                                                                                                                                                                           |
| `pnpm build`                                                                | Passed; Serwist and all existing hosted/dynamic routes remained. First sandbox attempt could not reach Google Fonts; network-enabled retry passed                                                |
| `pnpm build:native` and `pnpm exec cap sync`                                | Passed, including `/habits/today`, both platform copies and all three plugin registrations                                                                                                       |
| Android `assembleDebug`                                                     | Passed using the Android Studio JDK and installed SDK; final build completed 185 Gradle tasks                                                                                                    |
| iOS unsigned simulator build                                                | Blocked by installed Xcode environment: Xcode 26.6 reports matching iOS 26.5 platform components are missing and has no eligible build destination. SPM packages resolved successfully           |

Existing non-fatal warnings: Node's module-type/experimental-storage notices, Next's missing
`metadataBase`, a Node deprecation notice, and Gradle's generated flatDir warnings.

On the Android API 36.1 emulator, the final APK launched its bundled sign-in screen. Using
synthetic account/habit records seeded into local IndexedDB with networking disabled:

- The Today screen rendered all three fixtures and notification/exact-alarm permission status.
- Completing a habit persisted one pending operation and displayed the queued state.
- Both timers started and survived closing their panels. Countdown recovered at zero;
  count-up continued beyond its five-second goal.
- After installing the final APK, force-stopping and reopening, the same offline completion
  and pending operation remained. Countdown recovered at `00:00`; count-up showed `07:29`
  elapsed. Native connectivity reported offline and did not attempt cloud sync.
- The compact reminder setup and habit layout were visually inspected through a WebView screenshot.
- The app opened Android's notification permission dialog. After permission was allowed,
  editing the habit's time through its real form scheduled 30 native reminders while
  exact-alarm access remained denied. Android's alarm service retained scheduled work after
  backgrounding and killing the app process. This also exposed and verified a fix for the
  shared time input stripping `:` from `HH:mm`.

These checks used no Supabase session or hosted writes. Physical-device delivery,
real-account reconnect/merge, iOS runtime behavior and signed release builds remain
unverified; follow the checklist in [mobile-capacitor.md](./mobile-capacitor.md).

The emulator-only synthetic account, outbox, timers and scheduled reminders were cleared
after checking. Emulator networking was restored and the headless emulator was stopped.

## iOS sign-in follow-up

The user's iOS 26.1 simulator could open the app but sign-in showed the form's generic
password message. The root build, copied iOS assets and Xcode-built app were checked against
the configured Supabase URL/public key; all matched, with no placeholder configuration.
Recent WebKit logs contained repeated `NSURLErrorDomain` code `-1003`. A temporary native
URLSession probe inside that simulator reproduced `-1003` for the configured Supabase auth
hostname, including after a simulator restart without erasing data. A read-only auth settings
request from the Mac returned HTTP 200. No user credentials were submitted by the agent.

The shared sign-in form now distinguishes connection failures, rejected credentials,
unconfirmed email, throttling and service outages without displaying raw backend details.
The updated mobile suite passed 34 tests; the standalone sign-in/logout checks passed 5.
Lint, typechecking, the native static build and `cap sync ios` passed. The updated iOS app
also compiled successfully for the running simulator using the subsequently installed SDK.
The original iOS platform-component blocker above records the earlier environment.

The remaining sign-in blocker is simulator/network DNS resolution. Configure working
system DNS or a simulator-compatible VPN/network route, then retry in the simulator. The
earlier generic password message did not establish that the submitted password was wrong.

With Happ connected, a follow-up narrowed this further: basic `getaddrinfo` resolution
succeeded, but simulator URLSession requests to both Supabase and `example.com` failed with
`-1003`. HTTPS to `1.1.1.1` returned 200. The same native URLSession probe and curl on the Mac
reached Supabase (401 without an API key, as expected). A fresh disposable iOS 18.5 simulator
had the same hostname-based failure as iOS 26.1; restarting the user's CoreSimulator service
also did not resolve it. This is a simulator hostname/networking-path failure, rather than
proof that all system DNS lookup methods fail. Happ's settings were inspected read-only.
The user declined a temporary tunnel-engine change, so all VPN settings were preserved.
The empty test simulator was removed and the original simulator/app were reopened. Login
remains blocked in this simulator environment; physical-iPhone verification is still needed.

## Native logo follow-up

Capacitor's template launcher and splash artwork was replaced with the existing
`public/logo/512.png` artwork. `pnpm mobile:assets` generates the iOS AppIcon/splash catalog
and Android launcher, adaptive, round and splash resources using the installed Sharp package.
`mobile:sync` runs asset generation automatically. The native sign-in image and metadata
icons now use the existing `public/logo/` files, copied by the native build script.

Verification: asset generation, script syntax, targeted ESLint, `pnpm build:native`,
`cap sync ios`, the iOS simulator build and Android `:app:processDebugResources` passed.
The generated iOS icon is 1024×1024 without alpha; all fifteen Android launcher density
assets have the expected dimensions, and the legacy round icon has transparent corners.
The generated iOS icon and Android adaptive foreground were visually inspected.
The rebuilt iOS app was installed without erasing data, and its Habit Tracker logo was
confirmed on the simulator Home Screen.

The implementation is concentrated in:

- `capacitor.config.ts`, `ios/`, `android/`, package/lockfile and native build scripts.
- `src/lib/native/{connectivity,indexed-db-storage,sqlite-storage}.ts` and the native
  provider lifecycle, retaining Tauri SQLite and sharing IndexedDB in Capacitor.
- `src/features/habits/services/mobile-*.ts`, `device-reminders.ts` and
  `store/mobile-habit-store.ts`: account partitions, date/field outbox, conditional sync
  and device schedules.
- `src/components/pages/mobile/`, `native/app/habits/today/` and native navigation:
  Today, timer, reminder and sync/recovery controls.
- `src/features/habits/{hooks/use-habit-timer,utils/timer-session}.ts`, the existing web
  timer modal and shared time input.
- `tests/mobile-foundation.test.mjs`, `tests/mobile-sync.test.mjs` and this documentation.

## Physical iPhone signing follow-up

The generic `com.habittracker.mobile` identifier was unavailable to the selected Apple
Personal Team. Capacitor, both iOS build configurations and Android's application ID now
use `com.thansoe.habittracker.mobile`. The user's selected development team was preserved.

The Debug build for the connected physical iPhone passed with automatic provisioning.
Xcode created a matching development profile containing that phone. The signed app passed
`codesign --verify --deep --strict`, and its signed application/team entitlements match the
profile. `devicectl device install app` successfully installed it.

The first launch was rejected by iOS with a signing/entitlement/profile-trust security
message. Signature verification and the profile checks above passed; the developer trust
step on the phone remains pending. Open Settings → General → VPN & Device Management,
select the Apple ID under Developer App and trust it, then open Habit Tracker. Actual app
launch, sign-in, offline sync and reminder delivery on this physical phone remain unverified.
