# Security Policy

## Security Architecture

Just Believe Fitness ([jbfit.studio](https://jbfit.studio/)) is a **100% local-first** web application:

- **No user database or accounts:** Athlete stats, preferences, and workout history live only in your browser (`localStorage` and `IndexedDB`).
- **Direct Web Bluetooth:** Sensor telemetry stays in browser memory and is never streamed to a backend.
- **Stateless cloud sync proxies:** Optional `/api/strava-token` and `/api/garmin-sync` Netlify Functions act strictly as HTTPS pass-through relays with strict input validation, payload caps, and `Cache-Control: no-store`. They never persist credentials, tokens, or workout files.
- **Automated continuous checks:** Every push and pull request runs Gitleaks secret scanning, `npm audit --omit=dev` (blocking), CodeQL static analysis, unit/integration tests, `oxlint`, CSP/security-header & bundle-budget regression audits, and headless Chromium visual/accessibility checks. A weekly scheduled audit checks all dev and runtime dependencies (`npm audit`).

## Supported Versions

Only the latest deployment on `main` is actively maintained and receives security updates.

## Reporting a Vulnerability

If you discover a security vulnerability (for example in the Netlify serverless proxies, OAuth handling, CSP headers, or `.FIT`/`.TCX` parsing), please report it privately instead of opening a public issue:

- **Email:** [dev@jbfit.studio](mailto:dev@jbfit.studio)
- **GitHub:** Use **Security → Advisories → Report a vulnerability** on this repository if enabled.

Please include steps to reproduce and the affected file(s) or endpoint(s). We aim to acknowledge reports within 48 hours and publish a fix promptly.
