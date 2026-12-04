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

## Phase 4 responsive and visual polish — 2026-12-04

### Findings and corrections

- The supplied complete logo and the existing `/logo-erickson-light.png` both contain the house, ERICKSON and REAL ESTATE wordmarks, and lower key. The source asset was not clipped. Its 500 × 500 canvas had visible artwork only within x=160–338 and y=145–355, leaving substantial transparent padding that made the sidebar rendering appear too small.
- Added `/logo-erickson-admin.png`, a sidebar-only derivative trimmed to the existing artwork with 8 px of transparent safety padding. It preserves the original pixels, colors, composition, and proportions. The source logo remains untouched; the login and public website do not use the derivative.
- Increased the sidebar and drawer logo presentation and removed the crop-based 160% image sizing. The full lower key is visible in the expanded, collapsed, and mobile drawer renders.
- Reduced only shell exterior spacing: desktop padding/gap from 0.9 rem to 0.5/0.55 rem; mobile shell padding from 0.5 rem to 0.375 rem. Module-internal spacing, cards, tables, and page styles were not changed. The original header and footer styling remains in place and follows the workspace width.
- The desktop sidebar uses the dynamic viewport height, remains sticky, and keeps navigation in an `overflow-y: auto` region with account actions anchored below it. It has no unnecessary scroll when all links fit and allows scrolling in a short window. The mobile drawer retains independent scrolling, dynamic viewport sizing, and fixed account actions; navigation link targets remain 48 px high while non-interactive gaps were modestly reduced.

### Samsung Internet appearance

The application sets the authenticated workspace background to `#f8f8f8` and has no administrative `prefers-color-scheme: dark` override. The attached Samsung Internet recording shows the workspace darkened by browser content rendering, consistent with Samsung Internet's “Force dark mode for web content” option. No speculative application theme change was made. Samsung documents this control under **Menu → Settings → Webpage view and scrolling → Dark mode → Force dark mode for web content**; it can be disabled while retaining the browser's dark interface ([Samsung support](https://www.samsung.com/de/support/mobile-devices/wie-nutze-ich-den-nachtmodus-auf-meinem-galaxy-smartphone/)). Menu wording may vary by browser/device version.

### Evidence and validation

- Playwright evidence is local synthetic shell-fixture content, visibly labeled as such; it is not production data or physical-device verification. Screenshots and short desktop/mobile drawer recordings were generated outside the repository.
- Focused login and shell Playwright run: 16 passed, 10 skipped by the existing project-specific test conditions. Updated shell-only run: 9 passed, 9 skipped. Coverage includes expanded/collapsed states, logo asset loading, 1440 × 900, 1366 × 768, laptop/tablet/mobile widths, zoom-equivalent CSS viewport sizes, short desktop navigation scrolling, short/landscape mobile drawer scrolling, fixed account controls, and drawer focus/Escape behavior.
- ESLint: passed. TypeScript: passed. Production build: passed. `git diff --check`: passed.
- These viewport tests do not constitute physical device acceptance. Owner confirmation on the Windows laptop and Samsung Galaxy S22 Ultra remains pending for the deployed refinement.

### Release status

- Refinement branch: `codex/admin-shell-responsive-polish`.
- Pull request, CI/Preview, and production deployment: pending publication and checks.
- Production remained read-only and was not changed during this refinement.
