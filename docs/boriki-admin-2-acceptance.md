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
- Pull request: [#36 — Polish Borikí Admin responsive shell and logo](https://github.com/borikipr/borikipr-web/pull/36).
- Production merge commit: `5686d7644db6a95f053d9a7d703a46122923550d`.
- Vercel Production deployment: deployment `8287127734`, completed successfully for the merge commit.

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

- Production login and navigation implementation were previously released and accepted in Phases 2–3. The responsive shell refinement is included in PR #36 and the production merge/deployment listed above.
- No production property, customer, or administrative records were modified. Authentication, database configuration, and infrastructure were not changed.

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
- The owner confirmed completion of the final physical review on the Windows laptop and Samsung Galaxy S22 Ultra. This is owner-reported physical acceptance; it is distinct from the automated viewport tests and Computer Use evidence. No new screenshots or recordings were requested.

### Release status

- Refinement branch: `codex/admin-shell-responsive-polish`.
- PR #36 merged as `5686d7644db6a95f053d9a7d703a46122923550d`; GitHub Actions and Vercel Preview passed. Production deployment `8287127734` completed successfully.
- The production-domain sidebar logo asset returned HTTP 200 as `image/png` and was verified at 195 × 227 pixels (5,292 bytes).
- The production deployment was verified through Vercel deployment status and the public asset. Automated authenticated post-deployment inspection of all production modules was not completed; owner physical acceptance covers the final visual review. Local fixture screenshots remain synthetic and are not production module screenshots.
- The Samsung Internet darkened workspace is consistent with the browser's “Force dark mode for web content” setting; application CSS was left unchanged.

## Final owner acceptance — 2026-12-04

- The owner replied “ya esta” after receiving the combined physical acceptance checklist. Recorded as owner confirmation that the Windows laptop and Samsung Galaxy S22 Ultra checks are complete and accepted. No additional physical testing was performed or claimed by Codex.
- The owner accepted the production visual implementation. Automated responsive tests, deployment checks, and owner physical verification are recorded as separate evidence categories.
- **Final Phase 4 status: PASS — owner accepted the responsive and visual polish.** No production records, credentials, authentication behavior, database configuration, or infrastructure were modified by this refinement.

## Borikí Admin 2.1 Adaptive Glass — release acceptance

The owner approved the rendered design at `fd682e7c9e7eb288a3b2f320558ee1f427832655`. Adaptive Glass replaces the permanent desktop sidebar with a sticky horizontal header and restores the original workspace width. Horizontal labels appear from 1152 CSS pixels and their icons from 1344 CSS pixels. The account disclosure contains **Mi perfil** and **Cerrar sesión** and submits to the existing logout action.

At narrower widths the Glass Ejecutivo drawer retains its gold active state, focus handling, and scroll when height requires it. The drawer uses **Borikí Admin / Panel interno** text in place of the corporate logo. The original login, authenticated footer, page layouts, authentication, permissions, and business logic are preserved.

- Approved branch: `codex/boriki-admin-2-1-adaptive-glass`.
- Release: [PR #38](https://github.com/borikipr/borikipr-web/pull/38), merged as `c67ab476eb214d93eae10f3b1e28a7a010f5eb30`. The merge tree matches the approved commit.
- Release checks: [PR GitHub Actions](https://github.com/borikipr/borikipr-web/actions/runs/47360674427) and [post-merge main CI](https://github.com/borikipr/borikipr-web/actions/runs/47362790758) passed. Vercel Preview deployment `8289119923` succeeded.
- Production: [Vercel deployment](https://vercel.com/cedric-j-santiagos-projects/borikipr-web/ExKbDXzvHR6p3N3uZtRZDhXsPadb) `8289414088` succeeded. The canonical domain showed Admin 2.1.
- Local validation: 13 Playwright tests and 35 focused tests passed. ESLint, TypeScript, the production build, and whitespace checks passed.
- Dashboard, Propiedades, and Mi perfil ran on real local application routes using synthetic records. The local production build returned HTTP 404 for the development fixture. Logout cleared the synthetic session and protected routes redirected to the approved login.
- Browser zoom was exercised at 100%, 125%, 150%, and 200% in Chromium. This is browser evidence. Physical device confirmation is recorded separately.

### Production verification

- Signed-in Edge Personal 2 reached Dashboard, Propiedades, Leads, Firmas, Testimonios, Analytics, Equipo, and Mi perfil. Desktop navigation, active routes, the sticky header, full-width content, and the original footer were verified. The account disclosure opened from the keyboard, restored focus on Escape, and opened Mi perfil.
- Simulated browser viewports confirmed horizontal navigation at 1152 px and the drawer at 1151 px, with icons appearing at 1344 px. The drawer showed the text brand, active item, and account actions. Its contents fit at 390 × 844 and scrolled at 390 × 500 and 844 × 390. Selecting Propiedades closed it. Resizing to desktop while open restored focus and page scrolling.
- Production logout through the desktop account menu reached the approved login. A subsequent visit to the protected inventory redirected to login. The logo, recovery link, and dark footer were present. The public development fixture returned HTTP 404. No production records or infrastructure settings were changed as part of verification.

### Limitation and owner acceptance

- The Propiedades inventory has pre-existing page-level horizontal overflow at 768 px and 844 px. The inventory filter and row grids retain fixed minimum widths. Admin 2.0 at `b7f6598d0102f31c834ef460ab8e248d22e21619` reproduced the same behavior with isolated synthetic records. The navigation shell and drawer fit those viewports. This navigation release preserves the inventory module.
- Physical verification on Windows and the Samsung Galaxy S22 Ultra in Samsung Internet remains pending owner confirmation. Desktop browser viewport simulation is recorded as production browser verification.
- **Status: PARTIAL — deployed and technically verified. Owner physical acceptance and acknowledgment of the existing tablet inventory limitation are pending.**
