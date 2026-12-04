import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const evidenceDir = process.env.ADMIN_SHELL_EVIDENCE_DIR || path.join(process.env.TEMP || ".", "boriki-admin-shell-evidence");

async function shell(page: import("@playwright/test").Page, pathAndQuery = "/admin-shell-preview?view=dashboard") {
  await page.goto(pathAndQuery);
  await expect(page.locator("[data-admin-shell-preview]")).toBeVisible();
  await expect(page.getByText(/Fixture local del shell/)).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
}

test("desktop sidebar preserves navigation, collapses intentionally, persists preference, and updates active route", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop shell states run in the desktop Chromium project.");
  await mkdir(evidenceDir, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await shell(page);
  await page.evaluate(() => window.history.pushState({}, "", "/admin"));

  const nav = page.getByRole("navigation", { name: "Navegación admin" });
  for (const [label, href] of [
    ["Dashboard", "/admin"],
    ["Propiedades", "/admin/propiedades"],
    ["Leads", "/admin/leads"],
    ["Firmas", "/admin/signatures"],
    ["Testimonios", "/admin/testimonios"],
    ["Analytics", "/admin/analytics"],
    ["Equipo", "/admin/equipo"],
  ]) {
    await expect(nav.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
  }
  await expect(page.getByRole("link", { name: "Mi perfil", exact: true })).toHaveAttribute("href", "/admin/profile");
  await expect(page.getByRole("link", { name: "Ver website", exact: true })).toHaveAttribute("href", "/");
  await expect(page.getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  await expect(page.locator('[aria-label^="Sesión:"]')).toBeVisible();

  const shellRoot = page.locator("[data-admin-shell]");
  const sidebar = page.locator("[data-admin-sidebar]");
  const propertyLink = page.getByRole("navigation", { name: "Navegación admin" }).getByRole("link", { name: "Propiedades", exact: true });
  const header = page.locator("header").first();
  const logo = sidebar.locator("[data-brand-logo]");
  const footer = page.locator("[data-admin-shell] footer");
  const desktopNavMetrics = await nav.evaluate((element) => ({ client: element.clientHeight, scroll: element.scrollHeight }));
  expect(desktopNavMetrics.scroll).toBeLessThanOrEqual(desktopNavMetrics.client);
  await expect(shellRoot).toHaveAttribute("data-collapsed", "false");
  expect(await sidebar.evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(264);
  expect(await logo.evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(80);
  const desktopLogo = sidebar.locator("[data-brand-logo] img");
  await expect(desktopLogo).toBeVisible();
  expect(await desktopLogo.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBeTruthy();
  expect(await desktopLogo.getAttribute("src")).toContain("logo-erickson-admin.png");
  expect(await header.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(13, 27, 42)");
  expect(await shellRoot.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(248, 248, 248)");
  expect(await footer.evaluate((element) => getComputedStyle(element).borderRadius)).toBe("0px");
  await page.screenshot({ path: path.join(evidenceDir, "01-dashboard-expanded-1440x900.png"), fullPage: true });
  await expect(nav.getByRole("link", { name: "Dashboard", exact: true })).toHaveAttribute("aria-current", "page");

  await page.getByRole("button", { name: "Contraer barra lateral" }).click();
  await expect(shellRoot).toHaveAttribute("data-collapsed", "true");
  await expect(page.getByRole("button", { name: "Expandir barra lateral" })).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => sidebar.evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(76);
  expect(await logo.evaluate((element) => Math.round(element.getBoundingClientRect().width))).toBe(72);
  await expect(sidebar.locator("[data-brand-copy]")).toBeHidden();
  await expect(propertyLink.locator("[data-nav-label]")).toBeHidden();
  await expect(sidebar.locator(".groupLabel").first()).toBeHidden();
  await expect(propertyLink).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("boriki-admin-sidebar-collapsed"))).toBe("true");
  await propertyLink.hover();
  await expect(page.getByRole("tooltip", { name: "Propiedades" })).toBeVisible();
  await page.screenshot({ path: path.join(evidenceDir, "10-sidebar-hover-state.png"), fullPage: true });
  await propertyLink.focus();
  await expect(page.getByRole("tooltip", { name: "Propiedades" })).toBeVisible();
  await page.screenshot({ path: path.join(evidenceDir, "09-collapsed-tooltip-focus.png"), fullPage: true });
  await page.goto("/admin-shell-preview?view=dashboard");
  await expect(shellRoot).toHaveAttribute("data-collapsed", "true");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(sidebar.locator(".groupLabel").first()).toBeHidden();
  await page.screenshot({ path: path.join(evidenceDir, "02-dashboard-collapsed-1440x900.png"), fullPage: true });

  await page.evaluate(() => window.history.pushState({}, "", "/admin/propiedades"));
  await expect(nav.getByRole("link", { name: "Propiedades", exact: true })).toHaveAttribute("aria-current", "page");
  await page.screenshot({ path: path.join(evidenceDir, "08-active-property-route-collapsed.png"), fullPage: true });
  await page.getByRole("button", { name: "Expandir barra lateral" }).click();
  await expect(shellRoot).toHaveAttribute("data-collapsed", "false");
  await expect(propertyLink.locator("[data-nav-label]")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("boriki-admin-sidebar-collapsed"))).toBe("false");
});

test("property inventory widths remain usable on laptop in both sidebar states", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Laptop shell states run in the desktop Chromium project.");
  await mkdir(evidenceDir, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await shell(page, "/admin-shell-preview?view=properties");
  const shellRoot = page.locator("[data-admin-shell]");
  const inventory = page.getByRole("region", { name: "Tabla sintética de propiedades" });
  await expect(inventory).toBeVisible();
  await expect(inventory.getByText("Casa fixture A")).toBeVisible();
  await page.screenshot({ path: path.join(evidenceDir, "03-inventory-expanded-1280x800.png"), fullPage: true });
  await page.getByRole("button", { name: "Contraer barra lateral" }).click();
  await expect(shellRoot).toHaveAttribute("data-collapsed", "true");
  const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
  expect(layout.document).toBeLessThanOrEqual(layout.viewport);
  await page.screenshot({ path: path.join(evidenceDir, "04-inventory-collapsed-1280x800.png"), fullPage: true });
});

test("dense Lead 360 fixture remains readable and fits the workspace", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Dense workspace check runs in the desktop Chromium project.");
  await mkdir(evidenceDir, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await shell(page, "/admin-shell-preview?view=leads");
  await expect(page.getByRole("heading", { name: "Lead 360" })).toBeVisible();
  await expect(page.getByText("Caso sintético 01")).toBeVisible();
  const layout = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
  expect(layout.document).toBeLessThanOrEqual(layout.viewport);
  await page.screenshot({ path: path.join(evidenceDir, "05-dense-lead360-fixture-1440x900.png"), fullPage: true });
});

test("desktop breakpoints keep the shell within the viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Desktop width checks run in desktop Chromium.");
  await shell(page);
  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(viewport);
    const widths = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(widths.document, `desktop width ${viewport.width}`).toBeLessThanOrEqual(widths.viewport);
    await expect(page.locator("[data-admin-sidebar]")).toBeVisible();
  }
  for (const zoomEquivalent of [{ width: 1152, height: 720, sidebar: true }, { width: 960, height: 600, sidebar: false }]) {
    await page.setViewportSize({ width: zoomEquivalent.width, height: zoomEquivalent.height });
    const widths = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(widths.document, `zoom-equivalent CSS viewport ${zoomEquivalent.width}`).toBeLessThanOrEqual(widths.viewport);
    if (zoomEquivalent.sidebar) {
      await expect(page.locator("[data-admin-sidebar]")).toBeVisible();
    } else {
      await expect(page.locator("[data-admin-sidebar]")).toBeHidden();
      await expect(page.getByRole("button", { name: "Abrir menú de administración" })).toBeVisible();
    }
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.screenshot({ path: path.join(evidenceDir, "14-laptop-1366x768.png"), fullPage: true });
  await page.setViewportSize({ width: 1366, height: 500 });
  const shortDesktopNav = page.locator('[data-admin-sidebar] nav[aria-label="Navegación admin"]');
  const shortDesktopMetrics = await shortDesktopNav.evaluate((element) => ({ client: element.clientHeight, scroll: element.scrollHeight }));
  expect(shortDesktopMetrics.scroll).toBeGreaterThan(shortDesktopMetrics.client);
  await shortDesktopNav.getByRole("link", { name: "Firmas", exact: true }).scrollIntoViewIfNeeded();
  await expect(page.getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  await page.screenshot({ path: path.join(evidenceDir, "15-desktop-short-window-sidebar-scroll.png"), fullPage: true });
});

test("mobile drawer is independent, traps focus, closes on Escape and restores focus", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile-chromium", "Mobile drawer behavior runs in the touch-capable project.");
  await mkdir(evidenceDir, { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await shell(page);
  const trigger = page.getByRole("button", { name: "Abrir menú de administración" });
  await expect(trigger).toBeVisible();
  await expect(page.locator("[data-admin-sidebar]")).toBeHidden();
  await page.screenshot({ path: path.join(evidenceDir, "06-mobile-closed-390x844.png"), fullPage: true });

  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "Menú de administración" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link", { name: "Firmas", exact: true })).toHaveAttribute("href", "/admin/signatures");
  await expect(drawer.getByRole("link", { name: "Mi perfil", exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  const mobileLogo = drawer.locator("[data-mobile-brand-logo] img");
  await expect(mobileLogo).toBeVisible();
  expect(await mobileLogo.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBeTruthy();
  expect(await mobileLogo.getAttribute("src")).toContain("logo-erickson-admin.png");
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  expect(await page.evaluate(() => localStorage.getItem("boriki-admin-sidebar-collapsed"))).toBe("false");
  await page.screenshot({ path: path.join(evidenceDir, "07-mobile-drawer-open-390x844.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 500 });
  await expect(drawer.getByRole("link", { name: "Mi perfil", exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  await drawer.getByRole("link", { name: "Firmas", exact: true }).scrollIntoViewIfNeeded();
  await expect(drawer.getByRole("link", { name: "Firmas", exact: true })).toBeVisible();
  const shortDrawer = await drawer.evaluate((element) => ({
    height: element.clientHeight,
    navClientHeight: element.querySelector("nav")?.clientHeight ?? 0,
    navScrollHeight: element.querySelector("nav")?.scrollHeight ?? 0,
    logoWithinDrawer: element.querySelector("[data-mobile-brand-logo]")?.getBoundingClientRect().bottom ?? 0,
  }));
  expect(shortDrawer.logoWithinDrawer).toBeLessThanOrEqual(shortDrawer.height);
  expect(shortDrawer.navScrollHeight).toBeGreaterThan(shortDrawer.navClientHeight);
  await page.screenshot({ path: path.join(evidenceDir, "12-mobile-drawer-short-390x500.png"), fullPage: true });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(drawer.getByRole("link", { name: "Mi perfil", exact: true })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Cerrar sesión", exact: true })).toBeVisible();
  await drawer.getByRole("link", { name: "Dashboard", exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(evidenceDir, "13-mobile-drawer-landscape-844x390.png"), fullPage: true });
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("[data-admin-sidebar]")).toBeVisible();
  expect(await page.locator("[data-admin-shell]").getAttribute("data-collapsed")).toBe("false");
  for (const viewport of [{ width: 1023, height: 768 }, { width: 768, height: 1024 }, { width: 412, height: 915 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport);
    await expect(page.locator("[data-admin-sidebar]")).toBeHidden();
    await expect(page.getByRole("button", { name: "Abrir menú de administración" })).toBeVisible();
    const widths = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(widths.document, `mobile/tablet width ${viewport.width}`).toBeLessThanOrEqual(widths.viewport);
  }
});

test("limited access and reduced-motion preferences remain respected", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Navigation permission and reduced-motion checks run in desktop Chromium.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await shell(page, "/admin-shell-preview?access=limited");
  const nav = page.getByRole("navigation", { name: "Navegación admin" });
  await expect(nav.getByRole("link", { name: "Propiedades" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Leads" })).toBeVisible();
  for (const label of ["Firmas", "Testimonios", "Analytics", "Equipo"]) {
    await expect(nav.getByRole("link", { name: label, exact: true })).toHaveCount(0);
  }
  const transitionDuration = await nav.getByRole("link", { name: "Propiedades" }).evaluate((element) => getComputedStyle(element).transitionDuration);
  expect(transitionDuration.split(",").every((duration) => Number.parseFloat(duration) === 0)).toBeTruthy();
});

test("sidebar preference storage failures leave the navigation usable", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Storage resilience runs in desktop Chromium.");
  await page.addInitScript(() => {
    const unavailable = () => { throw new DOMException("Storage unavailable", "SecurityError"); };
    Object.defineProperty(Storage.prototype, "getItem", { value: unavailable });
    Object.defineProperty(Storage.prototype, "setItem", { value: unavailable });
  });
  await shell(page);
  await page.getByRole("button", { name: "Contraer barra lateral" }).click();
  await expect(page.getByRole("button", { name: "Expandir barra lateral" })).toBeVisible();
});

test("records the desktop transition, tooltip, route active state, and mobile drawer", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "One shell recording is sufficient.");
  await mkdir(evidenceDir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: evidenceDir, size: { width: 1440, height: 900 } } });
  const page = await context.newPage();
  await shell(page);
  await page.waitForTimeout(250);
  await page.getByRole("button", { name: "Contraer barra lateral" }).click();
  await page.waitForTimeout(340);
  const nav = page.getByRole("navigation", { name: "Navegación admin" });
  await nav.getByRole("link", { name: "Propiedades", exact: true }).hover();
  await expect(page.getByRole("tooltip", { name: "Propiedades" })).toBeVisible();
  await page.waitForTimeout(450);
  await page.evaluate(() => window.history.pushState({}, "", "/admin/leads"));
  await expect(nav.getByRole("link", { name: "Leads", exact: true })).toHaveAttribute("aria-current", "page");
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Expandir barra lateral" }).click();
  await page.waitForTimeout(340);
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page.getByRole("button", { name: "Abrir menú de administración" });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Menú de administración" })).toBeVisible();
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  const video = page.video();
  await context.close();
  if (video) await video.saveAs(path.join(evidenceDir, "11-admin-shell-interactions.webm"));
});

test("records mobile drawer opening, scrolling, and closing", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "One mobile drawer recording is sufficient.");
  await mkdir(evidenceDir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: evidenceDir, size: { width: 390, height: 844 } } });
  const page = await context.newPage();
  await shell(page);
  await page.getByRole("button", { name: "Abrir menú de administración" }).click();
  const drawer = page.getByRole("dialog", { name: "Menú de administración" });
  await expect(drawer).toBeVisible();
  await page.waitForTimeout(300);
  await page.setViewportSize({ width: 390, height: 480 });
  await drawer.getByRole("link", { name: "Firmas", exact: true }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(250);
  await page.keyboard.press("Escape");
  const video = page.video();
  await context.close();
  if (video) await video.saveAs(path.join(evidenceDir, "16-mobile-drawer-scroll.webm"));
});
