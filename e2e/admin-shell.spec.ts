import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const evidenceDir = process.env.ADMIN_SHELL_EVIDENCE_DIR;
const fixture = "/admin-shell-preview";
const desktopNav = (page: Page) => page.getByRole("navigation", { name: "Navegación admin", exact: true });
const account = (page: Page) => page.getByRole("button", { name: /^Cuenta de / });
const drawerTrigger = (page: Page) => page.getByRole("button", { name: "Abrir menú de administración" });
const drawer = (page: Page) => page.getByRole("dialog", { name: "Menú de administración" });

const items = [
  ["Dashboard", "/admin"],
  ["Propiedades", "/admin/propiedades"],
  ["Leads", "/admin/leads"],
  ["Firmas", "/admin/signatures"],
  ["Testimonios", "/admin/testimonios"],
  ["Analytics", "/admin/analytics"],
  ["Equipo", "/admin/equipo"],
] as const;

async function openFixture(page: Page, query = "?view=dashboard") {
  await page.goto(fixture + query);
  await expect(page.getByText(/Fixture local del shell/)).toBeVisible();
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
}

async function showRoute(page: Page, route: string) {
  // The fixture's HTML can arrive before App Router connects pushState to usePathname.
  await page.waitForFunction(() => window.history.pushState !== History.prototype.pushState);
  await page.evaluate((href) => window.history.pushState({}, "", href), route);
}

async function photo(page: Page, filename: string) {
  if (!evidenceDir) return;
  await mkdir(evidenceDir, { recursive: true });
  await page.screenshot({ path: path.join(evidenceDir, filename), animations: "disabled" });
}

async function expectFullWorkspace(page: Page) {
  const dimensions = await page.evaluate(() => {
    const content = document.querySelector("#admin-content")!.getBoundingClientRect();
    const header = document.querySelector("[data-admin-header]")!.getBoundingClientRect();
    const footer = document.querySelector("[data-admin-shell] footer")!.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    return { contentX: content.left, contentWidth: content.width, headerWidth: header.width,
      footerWidth: footer.width, width, scrollWidth: document.documentElement.scrollWidth };
  });
  expect(dimensions.contentX).toBe(0);
  expect(dimensions.contentWidth).toBe(dimensions.width);
  expect(dimensions.headerWidth).toBe(dimensions.width);
  expect(dimensions.footerWidth).toBe(dimensions.width);
  expect(dimensions.scrollWidth).toBe(dimensions.width);
}

test("desktop fits every authorized destination on one line and restores the full workspace", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "Desktop layout matrix.");
  await page.addInitScript(() => localStorage.setItem("boriki-admin-sidebar-collapsed", "true"));
  await openFixture(page, "?view=properties");
  await showRoute(page, "/admin/propiedades");
  await expect(desktopNav(page).getByRole("link", { name: "Propiedades" })).toHaveAttribute("aria-current", "page");
  for (const [width, height, filename] of [
    [1920, 1080, "01-desktop-1920x1080.png"], [1536, 864, "02-desktop-1536x864.png"],
    [1440, 900, "03-desktop-1440x900.png"], [1366, 768, "04-laptop-1366x768.png"],
    [1280, 800, "05-laptop-1280x800.png"], [1152, 768, "06-breakpoint-1152x768.png"],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(desktopNav(page)).toBeVisible();
    await expect(drawerTrigger(page)).toBeHidden();
    await expectFullWorkspace(page);
    for (const [name, href] of items) {
      await expect(desktopNav(page).getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    const desktopFit = await desktopNav(page).evaluate((nav) => {
      const links = [...nav.querySelectorAll("a")].map((link) => link.getBoundingClientRect());
      const website = nav.nextElementSibling!.querySelector("a")!.getBoundingClientRect();
      const identity = nav.nextElementSibling!.querySelector("button")!.getBoundingClientRect();
      return links.every((link, index) => link.top === links[0].top &&
        (index === 0 || link.left >= links[index - 1].right)) &&
        links.at(-1)!.right <= website.left && website.right <= identity.left &&
        identity.right <= document.documentElement.clientWidth;
    });
    expect(desktopFit, `${width}px header`).toBe(true);
    await photo(page, filename);
  }
  await expect(page.locator("[data-admin-sidebar], [data-admin-header] img")).toHaveCount(0);
  await page.setViewportSize({ width: 1151, height: 768 });
  await expect(drawerTrigger(page)).toBeVisible();
  await expect(desktopNav(page)).toBeHidden();
  await photo(page, "07-breakpoint-1151x768.png");
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [route, label] of [
    ["/admin/propiedades/ejemplo/editar", "Propiedades"], ["/admin/leads/casos", "Leads"],
    ["/admin/signatures/gobernanza", "Firmas"], ["/admin", "Dashboard"],
  ]) {
    await showRoute(page, route);
    await expect(desktopNav(page).getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    await expect(desktopNav(page).locator('[aria-current="page"]')).toHaveCount(1);
  }
  await page.locator("#admin-content").evaluate((content) => {
    if (content instanceof HTMLElement) content.style.minHeight = "160vh";
  });
  await page.evaluate(() => window.scrollTo(0, 420));
  await expect.poll(() => page.locator("[data-admin-header]").evaluate((header) => header.getBoundingClientRect().top)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
});

test("account disclosure works by keyboard, stays in bounds with a long name, and uses the existing logout form", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "Desktop disclosure.");
  await page.setViewportSize({ width: 1152, height: 768 });
  await openFixture(page, "?name=long");
  const trigger = account(page);
  await expect(trigger).toHaveAccessibleName("Cuenta de Alejandra María Santiago de la Cruz Hernández");
  await expect(page.getByRole("link", { name: "Ver website" })).toHaveAttribute("href", "/");
  await expect(page.getByRole("link", { name: "Ver website" })).not.toHaveAttribute("target", "_blank");
  const link = desktopNav(page).getByRole("link", { name: "Propiedades" });
  await link.hover();
  await expect(link).toBeVisible();
  await photo(page, "08-desktop-hover.png");
  await page.keyboard.press("Tab");
  await link.focus();
  expect(await link.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
  await photo(page, "09-desktop-keyboard-focus.png");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  const profile = page.getByRole("link", { name: "Mi perfil" });
  const logout = page.getByRole("button", { name: "Cerrar sesión" });
  await expect(profile).toHaveAttribute("href", "/admin/profile");
  await expect(logout.locator("xpath=..")).toHaveAttribute("method", "POST");
  await page.keyboard.press("Tab");
  await expect(profile).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(logout).toBeFocused();
  await expectFullWorkspace(page);
  const panel = await page.locator("#admin-account-panel").boundingBox();
  expect(panel!.x).toBeGreaterThanOrEqual(0);
  expect(panel!.x + panel!.width).toBeLessThanOrEqual(1152);
  const nameFits = await page.locator("#admin-account-panel p").evaluate((name) => name.scrollWidth === name.clientWidth);
  expect(nameFits).toBe(true);
  await photo(page, "10-desktop-account-long-name.png");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(profile).toBeHidden();
  await trigger.click();
  await page.getByRole("heading", { name: "Dashboard" }).click();
  await expect(profile).toBeHidden();
  await trigger.click();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(drawerTrigger(page)).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: /Borikí Admin, ir al Dashboard/ })).toBeFocused();
});

test("drawer keeps targets accessible with or without scrolling and restores focus and body scrolling", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "Explicit mobile/tablet viewport matrix.");
  await page.setViewportSize({ width: 412, height: 915 });
  await openFixture(page, "?view=leads");
  await showRoute(page, "/admin/leads/casos");
  await photo(page, "11-mobile-header-412x915.png");
  await drawerTrigger(page).click();
  const dialog = drawer(page);
  const close = dialog.getByRole("button", { name: "Cerrar menú de administración" });
  const signOut = dialog.getByRole("button", { name: "Cerrar sesión" });
  await expect(close).toBeFocused();
  await expect(page.locator("[data-admin-shell]")).toHaveJSProperty("inert", true);
  await expect(dialog.locator("img")).toHaveCount(0);
  await expect(dialog.getByText("Borikí Admin")).toBeVisible();
  await expect(dialog.getByText("Panel interno")).toBeVisible();
  for (const [name, href] of items) {
    await expect(dialog.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
  }
  await expect(dialog.getByRole("link", { name: "Leads" })).toHaveAttribute("aria-current", "page");
  const scroll = dialog.locator("[data-admin-drawer-scroll]");
  expect(await scroll.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
  await photo(page, "12-mobile-drawer-412x915.png");
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("link", { name: /Borikí Admin, ir al Dashboard/ })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(signOut).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("link", { name: /Borikí Admin, ir al Dashboard/ })).toBeFocused();

  for (const [width, height, filename] of [
    [390, 500, "13-mobile-short-390x500.png"], [844, 390, "14-mobile-landscape-844x390.png"],
  ] as const) {
    await page.setViewportSize({ width, height });
    expect(await scroll.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0);
    expect(await scroll.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
    const accountLinks = dialog.getByRole("link", { name: "Mi perfil" });
    await accountLinks.scrollIntoViewIfNeeded();
    await expect(accountLinks).toBeInViewport();
    await signOut.scrollIntoViewIfNeeded();
    await expect(signOut).toBeInViewport();
    await expect(close).toBeInViewport();
    await photo(page, filename);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(drawerTrigger(page)).toBeFocused();
  await expect(page.locator("[data-admin-shell]")).toHaveJSProperty("inert", false);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  await drawerTrigger(page).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("link", { name: /Borikí Admin, ir al Dashboard/ })).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(drawerTrigger(page)).toHaveAttribute("aria-expanded", "false");
  await drawerTrigger(page).click();
  await page.mouse.click(385, 220);
  await expect(drawerTrigger(page)).toBeFocused();
});

test("restricted access and reduced motion apply in both layouts, including zoom-equivalent widths", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "Responsive permission matrix.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFixture(page, "?access=limited&name=long");
  const expectedNames = ["Dashboard", "Propiedades", "Leads"];
  await expect(desktopNav(page).getByRole("link")).toHaveText(expectedNames);
  const box = await desktopNav(page).getByRole("link", { name: "Leads" }).evaluate((node) => getComputedStyle(node).transitionDuration);
  expect(box).toBe("0s");

  // Browser zoom at 125%, 150% and 200% on a 1440px viewport gives 1152, 960 and 720 CSS pixels.
  for (const [width, height] of [[1152, 720], [1024, 768], [960, 600], [768, 1024], [720, 450], [412, 915], [390, 844], [360, 800]]) {
    await page.setViewportSize({ width, height });
    await expectFullWorkspace(page);
    if (width >= 1152) {
      await expect(desktopNav(page).getByRole("link")).toHaveText(expectedNames);
      continue;
    }
    await drawerTrigger(page).click();
    await expect(desktopNav(page)).toBeHidden();
    await expect(drawer(page).getByRole("navigation").getByRole("link")).toHaveText(expectedNames);
    expect(await drawer(page).evaluate((element) => getComputedStyle(element).transitionDuration)).toBe("0s");
    await page.keyboard.press("Escape");
    await expect(drawerTrigger(page)).toBeFocused();
  }
});

test("a drawer link runs normal protected navigation and closes the drawer", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile-chromium", "Touch/mobile Chromium project.");
  await openFixture(page);
  await drawerTrigger(page).tap();
  await drawer(page).getByRole("link", { name: "Dashboard", exact: true }).tap();
  await expect(drawer(page)).toBeHidden();
  await expect(page).toHaveURL(/\/admin(?:\/login)?(?:\?|$)/);
  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
});

test("records responsive navigation with isolated example content", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop-chromium" || !evidenceDir, "Recording requires a local evidence path.");
  const output = evidenceDir ?? tmpdir();
  await mkdir(output, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: output, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  const video = page.video();
  try {
    await openFixture(page, "?view=leads");
    for (const [label, route] of [["Dashboard", "/admin"], ["Propiedades", "/admin/propiedades"], ["Leads", "/admin/leads/casos"]]) {
      await desktopNav(page).getByRole("link", { name: label, exact: true }).hover();
      await page.waitForTimeout(450);
      await showRoute(page, route);
      await expect(desktopNav(page).getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
      await page.waitForTimeout(450);
    }
    await account(page).click();
    await expect(page.getByRole("link", { name: "Mi perfil" })).toBeVisible();
    await page.waitForTimeout(700);
    await page.keyboard.press("Escape");
    for (const [width, height] of [[1280, 800], [1152, 768], [1024, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(500);
    }
    await drawerTrigger(page).click();
    await expect(drawer(page)).toBeVisible();
    await page.waitForTimeout(550);
    await page.setViewportSize({ width: 390, height: 500 });
    await drawer(page).getByRole("button", { name: "Cerrar sesión" }).scrollIntoViewIfNeeded();
    await page.waitForTimeout(650);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(450);
  } finally {
    await context.close();
  }
  await video?.saveAs(path.join(output, "adaptive-glass-interacciones.webm"));
});
