# Just Believe Fitness

[![CI & Security Verification](https://github.com/JohnBendfeldt/just-believe-fitness/actions/workflows/ci.yml/badge.svg)](https://github.com/JohnBendfeldt/just-believe-fitness/actions/workflows/ci.yml)
[![CodeQL Security Analysis](https://github.com/JohnBendfeldt/just-believe-fitness/actions/workflows/codeql.yml/badge.svg)](https://github.com/JohnBendfeldt/just-believe-fitness/actions/workflows/codeql.yml)

**Live studio:** [jbfit.studio](https://jbfit.studio) · **Built by:** [John Bendfeldt](https://johnbendfeldt.com/) · **Contact:** [dev@jbfit.studio](mailto:dev@jbfit.studio)

A **100% local-first, privacy-first** 5-zone indoor cycling, running, and rowing studio that connects **directly** over Bluetooth to **any Echelon stationary bike**, **standard FTMS bikes & trainers**, **FTMS treadmills**, **BLE running footpods**, **FTMS indoor rowers** (Concept2 PM5, WaterRower, etc.), **power pedals**, or **BLE cadence sensors**, plus **any Bluetooth heart rate monitor** — with **zero accounts, zero paywalls, and zero middleman bridge apps**.

> **A quick wink before you click:** Yes, the internet is drowning in vibe-coded apps right now that either ask for your credit card on screen two or turn out to be a glossy landing page with a "Join the Waitlist" button. **This isn't that.** Open [jbfit.studio](https://jbfit.studio), pair your devices, drop in your stats, and train. (And yes, it was built using **Gemini** and **Antigravity** — browse the commit history and you'll see we definitely didn't one-shot this.)

You don't have to download anything to train. If you *do* want a full-screen app icon on your phone, tablet, or desktop, you can install it straight from Chrome/Edge (**Install app** / **Add to Home Screen**) — unlike multi-gigabyte 3D training apps, **it's tiny** (a lightweight React/Vite PWA with a zero-trap network-only service worker, and optional voice coaching clips fetched only if you turn them on).

No machine nearby? Pick **Bike**, **Run**, or **Row** and flip on **Simulate** to test live 5-zone gauges, Burn Points, the floating HUD, Photo Studio, and `.FIT` export immediately.

---

## The Standout Feature: Floating Telemetry HUD (Watch or Do Anything)

You don't need to stare at a cartoon avatar or stay trapped inside a subscription video player just to track a workout.

- **Pop-Out Picture-in-Picture HUD (Android & Desktop):** Pop out a live 5-zone floating overlay — **Power / Pace / `/500m` Split, Cadence / Stroke Rate, Heart Rate, zone-colored effort header, timer/distance countdown, and Burn Points** (in **Speedometer Rings** or **Horizontal Bars**) — and float it over **anything**: your signed-in ad-free YouTube app, Netflix, live sports, Twitch, podcasts, or your desktop while you work or browse. If you just want crisp, accurate stat tracking while you watch or do something else, this is built for it.
- **Built-In YouTube Theater:** Prefer one tab? Open **YouTube Split Cinema** or the **Corner Mini-Player** with saved workout video bookmarks right inside the studio.

---

## Garmin `.FIT` Export & Training Status (Keep Your Sanity While Cross-Training)

If you're sidelined from outdoor training with an injury and cross-training indoors, few things are more demoralizing than putting in real aerobic work only for Garmin to ignore your machine and immediately slap you with **"Detraining."**

- **Genuine Binary Garmin `.FIT v2.0` Exporter:** Generates valid sport-typed `.FIT` files right in your browser (`cycling / indoor_cycling`, `running / treadmill`, `fitness_equipment / indoor_rowing`) with Power, Pace/Split, Cadence/Stroke Rate, Heart Rate, Distance, Calories, Normalized Power, and `W/kg` — plus an in-browser **`.TCX → .FIT` converter**.
- **Selectable `.FIT` Device Header Presets:** Choose **Garmin Edge 830 / Forerunner 965**, **Tacx Training App**, **Zwift Virtual Ride**, or **Standard .FIT** so Garmin Connect actually computes **Training Load & Unified Training Status** from your indoor workouts.
- **Garmin Connect Workflows (Zero Password Sharing, Zero Rate Limits):**
  - **Recommended (Phone & Desktop):** Export `.FIT` and upload directly at [Garmin Connect Import](https://connect.garmin.com/modern/import-data).
  - **Profile & History Sync:** Link Garmin's official read-only **Personal API (`GCDC_...`)** to import your weight, height, Max HR, FTP, and recent Garmin activities.
  - **Optional 1-Click Upload (Desktop Power Users):** Run `npm run garmin:token` locally from your residential IP to verify a session token in-browser.
- **Strava Sync & Manual Import:** Export `.FIT`/`.TCX` and tap **Strava Import** ([strava.com/upload/select](https://www.strava.com/upload/select)) with a 1-tap **Copy Title / Copy Description** block (free on any Strava account, zero API setup), **or** connect **1-click OAuth uploads** (automatically tagged as Ride, `Run`, or `Rowing`) using a Personal API app from [strava.com/settings/api](https://www.strava.com/settings/api) (requires a Strava subscription; credentials stay only in your browser and include a downloadable `256×256` PNG app icon). When both are linked, push to **Garmin**, **Strava**, or **Both** with automatic duplicate prevention.

---

## Supported Machines & Sensors (Bike · Run · Row)

- **All Echelon Smart Connect Bikes (`0bf669f0` / `0bf669f1`):**
  - **Motorized EX-Series (`31–33 lb` Heavy Flywheel + App Stepper Control):** **EX-3**, **EX-4s**, **EX-4s+**, **EX-5**, **EX-5s**, **EX-7s**, **EX-8s**, **EX-Pro**.
  - **Compact / Manual-Knob Series (`15 lb` Flywheel + Live Digital 1–32 Sensor):** **Connect Sport**, **Sport-s**, **EX-15**, **Connect Prime**, **EX-1 / EX-1LE**, **GT+**.
  - Speaks both the classic open handshake and **direct offline `0xF0 0xE0` challenge-response unlock for locked Echelon firmware** (zero Echelon app, subscription, or second device required), with post-auth verification and automatic flywheel curve & knob vs. motorized resistance detection. *(Tip: Force-close the official Echelon app before pairing, and avoid unnecessary firmware updates in case future updates introduce stricter locks.)*
- **Stationary Bikes & Trainers (FTMS `0x1826`/`0x2AD2`, Cycling Power `0x1818`, & Cadence `0x1816`):**
  - **FTMS Bikes & Trainers (`0x2AD2` + optional `0x2AD9` resistance control):** **Schwinn IC4 / 800IC**, **Bowflex C6**, **Yesoul**, **Merach**, **Domyos**, **Keiser M3i** (with converter), **Stages**, **Wattbike**, **Concept2 BikeErg (`PM5`)**, **Renpho AI Bike**, **Zycle**, **Joroto**, **Wahoo KICKR**, **Garmin Tacx**, **Zwift Ride / Hub**, **Saris**, **Elite**, **JetBlack**.
  - **Power Meter Pedals & Cranks (`0x2A63` watts + crank cadence):** **Favero Assioma**, **Garmin Rally / Vector**, **4iiii**, **Stages**, **Quarq**, **Magene**.
  - **Bluetooth Cadence Pods (`0x2A5B`):** **Wahoo RPM**, **Garmin Cadence**, **Magene**, **Coospo** on any mechanical spin bike (with on-screen virtual gear estimation).
- **Treadmills & Running Sensors (FTMS Treadmill `0x2ACD` & Running Speed & Cadence `0x1814`/`0x2A53`):**
  - **FTMS Treadmills (`0x2ACD` + optional `0x2AD9` motorized speed/incline control):** **Horizon 7.0 / 7.4 / 7.8 AT**, **Sole F63 / F80 / F85**, **Bowflex**, **Echelon Stride**, **Domyos**, **NoblePro**, **Technogym**, **AssaultRunner**, **Wahoo KICKR RUN**, and any standard FTMS treadmill (live pace `/mi`, speed, incline grade `%`, ACSM calories & estimated running power).
  - **BLE Footpods & Speed Sensors (`0x1814` / `0x2A53`):** **Stryd**, **Zwift RunPod**, **Garmin Foot Pod**, **NPE Runn**, and Polar stride sensors.
- **Indoor Rowers (FTMS Rower `0x2AD1`):**
  - **Concept2 RowErg (`PM5`)** *(handles Concept2's split `More Data` packets natively)*, **WaterRower (S4 / SmartRow / ComModule)**, **Ergatta**, **RP3**, **Echelon Row**, **Merach**, **Domyos**, and standard FTMS rowers — with live **`/500m` split**, **watts**, **stroke rate (`SPM`)**, **stroke count**, and **meters**.
- **Universal BLE Heart Rate (`0x180D` / `0x2A37`):** Works with **Polar**, **Wahoo TICKR**, **WHOOP**, **COROS**, **Coospo**, **Scosche**, **Suunto**, **Garmin** (*Broadcast Heart Rate*), **Apple Watch** (via an HR broadcast app — see below), and any standard BLE strap, armband, or watch.

---

## Sorry, iPhone & iPad Athletes (Extra Hoops & Workarounds)

First: **sorry for the extra hoops on iOS.** Apple forces all iPhone/iPad browsers onto WebKit and still blocks **Web Bluetooth** in Safari and Chrome on iOS, so direct sensor pairing won't work in Safari/Chrome there. Here are your workarounds:

1. **Fastest Free Workaround — Bluefy Browser:** Install the free **Bluefy** browser from the iOS App Store and open `https://jbfit.studio` inside Bluefy to pair your machine and heart rate monitor over Web Bluetooth right away.
2. **Watching Video / YouTube on iPhone Without Dropping Bluetooth:** iOS/Bluefy blocks canvas Picture-in-Picture pop-out for the floating HUD. Instead:
   - Use the built-in **YouTube Split / Corner Mini-Player** right inside the app, **or**
   - For **ad-free YouTube Premium**, start your video in the native YouTube app, swipe home so YouTube drops into its system PiP window, then switch back to **Bluefy** so your Bluetooth connection stays live underneath.
3. **Apple Watch Heart Rate:** Apple Watch doesn't natively broadcast standard BLE heart rate. Open a lightweight HR broadcast app on your Apple Watch & iPhone — such as **HeartCast**, **ECHO Heart Rate**, or **BlueHeart** — then tap **Pair Heart Rate** in the studio.
4. **Native iOS App via Xcode (Free — No \$99 Developer Account Needed):** This repo includes a zero-rewrite **Capacitor 8 + CoreBluetooth** native iOS wrapper (`ios/` + `capacitor.config.ts`) with background BLE and native Keep Awake. If you have a Mac with Xcode, you can build and run it natively on your own iPhone/iPad for **\$0** with a free personal Apple ID — see [`docs/IOS_APP_STORE_RELEASE.md`](docs/IOS_APP_STORE_RELEASE.md).

*(Android phones/tablets and Windows/macOS/Linux Chrome or Edge work natively out of the box with zero workarounds.)*

---

## Studio & Workout Highlights

- **Ready Out of the Box + Instant Athlete Calibration:** Starts with approachable defaults (`5'8"`, `165 lbs`, `150W` Bike/Row FTP, `9:00/mi` Run Threshold, `180 bpm` Max HR) and live-recalibrates every 5-zone arc, bar gauge, interval target, `W/kg` badge, and Burn Zone threshold to your stats.
- **Multi-Sport Workouts & Distance Challenges (Bike · Run · Row):**
  - **Cycling:** **Just Ride**, **23-Min Signature Burn**, **20-Min Burn Express**, **30-Min Power Pyramid**, **20-Min FTP Test**, **45-Min / 1-Hr / 2-Hr / 3-Hr Endurance**, plus **50K**, **50-Mile**, **100K**, and **100-Mile** Distance Challenges.
  - **Running:** **Just Run**, **23-Min Signature Burn Run**, **20-Min Treadmill HIIT Express**, **30-Min Incline & Tempo Climb**, plus **5K**, **10K**, and **Half Marathon** Distance Challenges.
  - **Rowing:** **Just Row**, **20-Min Signature Burn Row**, **15-Min Power Strokes HIIT**, **30-Min Steady State Aerobic**, plus **2,000m Erg Test**, **5,000m**, and **10,000m** Distance Challenges.
- **Three Cockpit Modes + Customizable Tiles & Icons:** Switch between **Speedometer Rings**, **Horizontal Zone Bars**, and **Full-Screen Focus Mode** (native fullscreen, guided interval coaching, dedicated Play/Pause transport, and customizable telemetry grid). Tap the **Layout** icon (`Customize Screen Layout`) to choose which metrics appear as your main tiles (for example, swap out Heart Rate for **Speed**, **Distance**, **Calories**, or **Avg Power**), pick a preset (**No Heart Rate**, **Clean 4-Tile**, **Heart Rate First**), or rearrange tiles and toolbar icons via modal controls or inline drag-and-drop — synced automatically across Main Studio, Focus Mode, and the Floating PiP HUD.
- **Opt-In Ambient Audio Coaching:** Synthesized voice cues and interval chimes played via the Web Audio API (`ambient` audio session) so they mix cleanly over Spotify, Apple Music, or podcasts without pausing your music. Off by default.
- **Post-Ride Photo Stat Studio:** Composite `1080×1350` camera/gallery/studio stat cards locally on an HTML5 `<canvas>` (photos never leave your device) and customize ride titles & notes.
- **100% Local-First Privacy (`/privacy` & `/terms`):** No user database, no analytics, no accounts. Profiles, settings, and ride history stay strictly in your browser's `localStorage` and `IndexedDB` unless you explicitly export or sync a ride.

---

## Open Source, Development & Native Builds

This project is open source — **take the code, edit it for your own setup, or fork it and make it even better.** PRs, bike-protocol tweaks, and bug fixes are welcome.

```bash
npm install
npm run dev          # Vite dev server + local /api/garmin-sync and /api/strava-token proxy
npm run verify       # Vitest + oxlint + tsc -b + Vite build + SEO/security/bundle audit + Chromium visual/a11y audit
npm run test:audit   # Fast standalone SEO, CSP/security header, CSS token & bundle budget check (after build)
```

Additional scripts & guides:

- **Security & Automated Guardrails:** See [`SECURITY.md`](SECURITY.md) (Dependabot, CodeQL, Gitleaks, weekly dependency issue tracking, and CSP/header checks).
- **Optional Self-Hosting Env Vars:** Copy `.env.example` if deploying to Netlify and optionally hosting your own Strava OAuth credentials server-side (`STRAVA_CLIENT_ID` / `STRAVA_CLIENT_SECRET`).
- **Garmin Residential Session Token Helper:** `npm run garmin:token`
- **iOS Native Wrapper (Capacitor 8 + CoreBluetooth):** `npm run ios:sync` and `npm run ios:open` — see [`docs/IOS_APP_STORE_RELEASE.md`](docs/IOS_APP_STORE_RELEASE.md)
- **Android Google Play Store TWA Guide:** [`docs/PLAY_STORE_RELEASE.md`](docs/PLAY_STORE_RELEASE.md)

## License

Released under the [MIT License](LICENSE).
