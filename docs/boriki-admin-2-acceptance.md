# Borikí Admin 2.0 — Acceptance

## Approved direction

- Borikí Glass Ejecutivo login with client-side password visibility control.
- Glass Ejecutivo collapsible desktop sidebar and mobile drawer.
- Original administrative module content and workspace styling, with only the shared navigation shell adapted.
- Existing authentication, authorization, and logout behavior retained.

## Release identity

- Repository: `borikipr/borikipr-web`.
- Feature branch: `codex/boriki-admin-2-login`.
- Approved local Phase 3 source commit: `f94f7e180c4cf9903f8223ebe4e9f193bec1b6c6`.
- Pull request: pending creation.
- Production merge and deployment: pending Phase 4 release.

## Implementation and preservation

The login redesign is limited to presentation and a client-side show/hide control. The shared shell retains permission-filtered destinations and invokes the existing logout server action. The administrative page components, business logic, authentication action, database configuration, and public website are outside the change set.

The local shell fixture is guarded by `NODE_ENV === "development"`; the production build returns 404 for `/admin-shell-preview`. An unauthenticated request to `/admin` renders the existing login rather than the protected dashboard.

## Validation evidence

- Login and shell Playwright checks: 15 passed; 9 intentionally skipped by existing viewport-specific test conditions.
- Authentication contract and maintenance tests: 20 passed.
- TypeScript: passed.
- ESLint: no errors (CSS modules are ignored by the JavaScript lint configuration).
- Production build: passed.
- Production-build smoke check: fixture route returned 404 without fixture content; unauthenticated `/admin` returned the login page.
- Production modules were inspected read-only in the authenticated browser. The per-module page sources are unchanged from the production baseline.
- Local screenshots and interaction recording are synthetic shell-fixture evidence; they are not production module or physical-device verification.

## Acceptance status

- Production login after release: pending.
- Production navigation and sidebar interaction: pending.
- Owner physical verification on Windows laptop and Samsung Galaxy S22 Ultra: pending.
- No production data or configuration was changed during preparation.

This document will be updated with the pull request, merge/deployment identity, post-deployment verification, and owner acceptance before project closure.
