import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";

let bundle: string;
test.use({ deviceScaleFactor: 2 });
test.beforeAll(async () => {
  const result = await build({
    stdin: { resolveDir: process.cwd(), loader: "tsx", contents: `
      import { createRoot } from "react-dom/client";
      import SignerFieldForm from "./app/firmar/sesion/SignerFieldForm";
      import SignerCompletionForm from "./app/firmar/sesion/SignerCompletionForm";
      import SignerRequiredFieldNavigator from "./app/firmar/sesion/SignerRequiredFieldNavigator";
      import CompletionConfirmation from "./app/firmar/completado/CompletionConfirmation";
      import { completionPresentation } from "./lib/signatures/signer/completion-presentation";
      const root = createRoot(document.getElementById("fixture"));
      const signature = { id: "signature", field_type: "signature", label: "Firma",
        required: true, completed: false, validation_limits: {}, page_index: 1 };
      window.fixture = (completed) => {
        if (completed === "draw") {
          root.render(<SignerFieldForm field={signature} csrf="synthetic" participantName="Firmante de prueba" />);
          return;
        }
        const fields = [
          { ...signature, completed: completed >= 1 },
          { ...signature, id: "date", field_type: "date", label: "Fecha", completed: completed >= 2 },
          { ...signature, id: "optional", required: false },
          { ...signature, id: "automatic", field_type: "date_signed" },
        ];
        root.render(<><SignerRequiredFieldNavigator fields={fields} />
          <div id="signer-field-signature"><input type="hidden" /><button>Campo firma</button></div>
          <div id="signer-field-date"><input aria-label="Fecha de prueba" /></div>
          <SignerCompletionForm fields={fields} csrf="synthetic" /></>);
      };
      window.completionFixture = (state) => root.render(<CompletionConfirmation
        presentation={completionPresentation(state)} finalizationPending={state.finalization === "pending"} />);
      window.addEventListener("boriki:signer-page", (event) => {
        document.body.dataset.highlighted = event.detail.fieldId;
      });
    ` },
    bundle: true, write: false, jsx: "automatic", platform: "browser",
    target: "es2020", define: { "process.env.NODE_ENV": '"production"' },
    plugins: [{
      name: "signer-icons",
      setup(hooks) {
        // Load only the two icons used by the fixture, instead of parsing the full icon catalog.
        hooks.onResolve({ filter: /^@tabler\/icons-react$/ }, () => ({ path: "signer-icons", namespace: "fixture" }));
        hooks.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({
          resolveDir: process.cwd(),
          contents: ["IconSignature", "IconX"].map((name) =>
            `export { default as ${name} } from "@tabler/icons-react/dist/esm/icons/${name}.mjs";`).join("\n"),
        }));
      },
    }],
  });
  bundle = result.outputFiles[0].text;
});

async function fixture(page: Page, scenario: string | number) {
  await page.route("http://signer.test/", (route) => route.fulfill({
    contentType: "text/html",
    body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{background:#222;color:white}.drawn-mark-canvas{display:block;width:100%;max-width:480px;height:auto;touch-action:none}</style><div id="fixture"></div>',
  }));
  await page.goto("http://signer.test/");
  await page.addScriptTag({ content: bundle });
  await show(page, scenario);
}

async function show(page: Page, scenario: string | number) {
  await page.evaluate((value) => (window as unknown as { fixture: (v: typeof value) => void }).fixture(value), scenario);
}

test("drawn signature starts at contact, clears, survives resize and keeps independent strokes", async ({ page, browserName }, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await fixture(page, "draw");
  await page.getByRole("button", { name: "Adoptar firma", exact: true }).click();
  await page.getByRole("tab", { name: "Dibujar", exact: true }).click();
  const canvas = page.getByLabel("Área para dibujar la firma");
  const adopt = page.getByRole("button", { name: "Adoptar firma dibujada" });
  await expect(adopt).toBeDisabled();
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  const pixel = (x: number, y: number) => canvas.evaluate((element, args) => {
    const surface = element as HTMLCanvasElement;
    return Array.from(surface.getContext("2d")!.getImageData(
      Math.floor(surface.width * args.x), Math.floor(surface.height * args.y), 1, 1,
    ).data);
  }, { x, y });
  const white = [255, 255, 255, 255];
  const capture = () => page.locator("input[name=strokes]").inputValue().then(JSON.parse);
  const touch = testInfo.project.name === "mobile-chromium";
  const client = browserName === "chromium" ? await page.context().newCDPSession(page) : null;
  const point = (x: number, y: number) => ({ x: bounds.x + x * bounds.width, y: bounds.y + y * bounds.height });
  async function stroke(x: number, y: number, cancelled = false) {
    const start = point(x, y), end = point(x + .14, y);
    if (touch && client) {
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [end] });
      await client.send("Input.dispatchTouchEvent", { type: cancelled ? "touchCancel" : "touchEnd", touchPoints: [] });
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end.x, end.y, { steps: 4 });
      await page.mouse.up();
    }
  }
  await expect.poll(() => pixel(.03, .03)).toEqual(white);
  await stroke(.25, .28);
  await expect(adopt).toBeEnabled();
  const first = await capture();
  expect(first[0][0].x).toBeCloseTo(.25, 1);
  expect(first[0][0].y).toBeCloseTo(.28, 1);
  const hover = point(.68, .70);
  if (client) await client.send("Input.dispatchMouseEvent", { type: "mouseMoved", pointerType: "pen", ...hover, buttons: 0 });
  else await page.mouse.move(hover.x, hover.y);
  expect(await capture()).toEqual(first);
  if (touch) {
    await stroke(.5, .47, true);
    expect(await capture()).toEqual(first);
  }
  await stroke(.65, .72);
  expect(await capture()).toHaveLength(2);
  await expect.poll(() => pixel(.03, .03)).toEqual(white);
  expect(await pixel(.52, .50)).toEqual(white);
  expect((await pixel(.30, .28))[0]).toBeLessThan(230);
  await page.emulateMedia({ colorScheme: "light" });
  await page.setViewportSize({ width: 825, height: 480 });
  await expect.poll(() => pixel(.03, .03)).toEqual(white);
  expect(await capture()).toHaveLength(2);
  await page.getByRole("tab", { name: "Escribir", exact: true }).click();
  await page.getByRole("tab", { name: "Dibujar", exact: true }).click();
  await expect(adopt).toBeEnabled();
  await page.getByRole("button", { name: "Limpiar", exact: true }).click();
  await expect(adopt).toBeDisabled();
  expect(await capture()).toEqual([]);
  await expect.poll(() => pixel(.30, .28)).toEqual(white);
  await canvas.scrollIntoViewIfNeeded();
  const redrawn = (await canvas.boundingBox())!;
  const pen = { x: redrawn.x + redrawn.width * .2, y: redrawn.y + redrawn.height * .5 };
  if (client) {
    await client.send("Input.dispatchMouseEvent", { type: "mousePressed", pointerType: "pen", ...pen, button: "left", buttons: 1, clickCount: 1 });
    await client.send("Input.dispatchMouseEvent", { type: "mouseMoved", pointerType: "pen", ...pen, x: pen.x + 35, buttons: 1 });
    await client.send("Input.dispatchMouseEvent", { type: "mouseReleased", pointerType: "pen", ...pen, x: pen.x + 35, button: "left", buttons: 0, clickCount: 1 });
  } else {
    await page.mouse.move(pen.x, pen.y);
    await page.mouse.down();
    await page.mouse.move(pen.x + 35, pen.y, { steps: 4 });
    await page.mouse.up();
  }
  await expect(adopt).toBeEnabled();
  expect(await capture()).toHaveLength(1);
  await expect(page.locator("input[name=drawingAspectRatio]")).toHaveValue("3");
  await client?.detach();
});

test("the full canvas remains drawable through all edges and after dense pen sampling", async ({ browser, browserName }) => {
  test.skip(browserName !== "chromium", "Canvas quadrant/pixel assertions use Chromium canvas inspection.");
  for (const dpr of [1, 2, 3]) {
    const context = await browser.newContext({
      viewport: { width: dpr === 1 ? 320 : dpr === 2 ? 390 : 768, height: 844 },
      deviceScaleFactor: dpr,
      isMobile: dpr !== 3,
      hasTouch: dpr !== 3,
    });
    const page = await context.newPage();
    const touchClient = dpr === 3 ? null : await context.newCDPSession(page);
    try {
      await fixture(page, "draw");
      await page.getByRole("button", { name: "Adoptar firma", exact: true }).click();
      await page.getByRole("tab", { name: "Dibujar", exact: true }).click();
      const canvas = page.getByLabel("Área para dibujar la firma");
      const adopt = page.getByRole("button", { name: "Adoptar firma dibujada" });
      await canvas.scrollIntoViewIfNeeded();
      const initialBounds = (await canvas.boundingBox())!;
      const point = (x: number, y: number, bounds = initialBounds) => ({ x: bounds.x + x * bounds.width, y: bounds.y + y * bounds.height });
      const inkAt = (x: number, y: number) => canvas.evaluate((element, at) => {
        const surface = element as HTMLCanvasElement;
        const px = Math.min(surface.width - 1, Math.max(0, Math.floor(surface.width * at.x)));
        const py = Math.min(surface.height - 1, Math.max(0, Math.floor(surface.height * at.y)));
        return Array.from(surface.getContext("2d")!.getImageData(px, py, 1, 1).data);
      }, { x, y });
      async function mouseStroke(from: { x: number; y: number }, to: { x: number; y: number }) {
        if (touchClient) {
          await touchClient.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
          await touchClient.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [to] });
          await touchClient.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        } else {
          await page.mouse.move(from.x, from.y);
          await page.mouse.down();
          await page.mouse.move(to.x, to.y, { steps: 12 });
          await page.mouse.up();
        }
      }
      for (const [x, y] of [[.12,.16],[.82,.16],[.12,.84],[.82,.84],[.5,.5]] as const) {
        await mouseStroke(point(x,y), point(Math.min(.96,x+.035), Math.min(.94,y+.035)));
      }
      // Exercise both directions across the entire width and height.
      await mouseStroke(point(.03,.42), point(.97,.42));
      await mouseStroke(point(.97,.58), point(.03,.58));
      await mouseStroke(point(.50,.03), point(.50,.97));
      const captured = await page.locator("input[name=strokes]").inputValue().then(JSON.parse) as Array<Array<{x:number;y:number}>>;
      expect(captured.length).toBe(8);
      expect(captured[5][0].x).toBeLessThan(.05);
      expect(captured[5].at(-1)!.x).toBeGreaterThan(.95);
      expect(captured[6][0].x).toBeGreaterThan(.95);
      expect(captured[6].at(-1)!.x).toBeLessThan(.05);
      expect(captured[7][0].y).toBeLessThan(.05);
      expect(captured[7].at(-1)!.y).toBeGreaterThan(.95);
      await expect(adopt).toBeEnabled();
      expect((await inkAt(.94,.42))[0]).toBeLessThan(230);
      expect((await inkAt(.06,.58))[0]).toBeLessThan(230);
      expect((await inkAt(.50,.94))[0]).toBeLessThan(230);

      // Reproduce dense high-frequency stylus samples. The previous code hit
      // its 2,000 point cap at x≈0.83 and stopped capturing the rest of a stroke.
      await page.getByRole("button", { name: "Limpiar", exact: true }).click();
      await canvas.evaluate((node) => {
        const surface = node as HTMLCanvasElement;
        const proto = HTMLCanvasElement.prototype;
        proto.setPointerCapture = () => {};
        proto.hasPointerCapture = () => false;
        proto.releasePointerCapture = () => {};
        const bounds = surface.getBoundingClientRect();
        surface.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true, pointerId: 9, isPrimary: true, pointerType: "pen", button: 0,
          clientX: bounds.left + bounds.width * .02, clientY: bounds.top + bounds.height * .5,
        }));
        const samples: PointerEvent[] = [];
        for (let index = 1; index <= 2_400; index++) {
          const progress = index / 2_400;
          samples.push(new PointerEvent("pointermove", {
            bubbles: true, pointerId: 9, isPrimary: true, pointerType: "pen", button: -1, buttons: 1,
            clientX: bounds.left + bounds.width * (.02 + progress * .96), clientY: bounds.top + bounds.height * .5,
          }));
        }
        const move = new PointerEvent("pointermove", {
          bubbles: true, pointerId: 9, isPrimary: true, pointerType: "pen", button: -1, buttons: 1,
          clientX: bounds.right - 1, clientY: bounds.top + bounds.height * .5,
        });
        Object.defineProperty(move, "getCoalescedEvents", { value: () => samples });
        surface.dispatchEvent(move);
        surface.dispatchEvent(new PointerEvent("pointerup", {
          bubbles: true, pointerId: 9, isPrimary: true, pointerType: "pen", button: 0,
          clientX: bounds.right - 1, clientY: bounds.top + bounds.height * .5,
        }));
      });
      const dense = await page.locator("input[name=strokes]").inputValue().then(JSON.parse) as Array<Array<{x:number;y:number}>>;
      expect(dense).toHaveLength(1);
      expect(dense[0].length).toBeLessThanOrEqual(2_000);
      expect(dense[0][0].x).toBeCloseTo(.02, 2);
      expect(dense[0].at(-1)!.x).toBeGreaterThan(.95);
      expect((await inkAt(.95,.5))[0]).toBeLessThan(230);
      await expect(adopt).toBeEnabled();

      let adoptedRightHalf = false;
      await page.route("**/api/signatures/session/field", async (route) => {
        const body = route.request().postData() || "";
        adoptedRightHalf = body.includes('"x":0.98');
        await route.fulfill({ status: 204 });
      });
      await page.route("http://signer.test/firmar/sesion", (route) => route.fulfill({ body: "Campo adoptado" }));
      await Promise.all([
        page.waitForURL("http://signer.test/firmar/sesion"),
        adopt.click(),
      ]);
      expect(adoptedRightHalf).toBe(true);
    } finally {
      await touchClient?.detach();
      await context.close();
    }
  }
});

test("completion stays blocked until each required field is saved", async ({ page }) => {
  await fixture(page, 0);
  const finish = page.getByRole("button", { name: "Finalizar", exact: true });
  await expect(finish).toBeDisabled();
  await expect(page.getByText(/Quedan 2 pendientes/)).toBeVisible();
  await show(page, 1);
  await expect(finish).toBeDisabled();
  await expect(page.getByText(/Queda 1 pendiente/)).toBeVisible();
  await page.getByRole("button", { name: "Próximo campo" }).click();
  await expect(page.getByLabel("Fecha de prueba")).toBeFocused();
  await expect(page.locator("body")).toHaveAttribute("data-highlighted", "date");
  await show(page, 2);
  await expect(finish).toBeEnabled();
  let submissions = 0;
  let confirm: () => void = () => {};
  const confirmed = new Promise<void>((resolve) => { confirm = resolve; });
  await page.route("**/api/signatures/session/complete", async (route) => {
    submissions++;
    if (submissions === 1) return route.fulfill({ status: 503 });
    await confirmed;
    await route.fulfill({ status: 204 });
  });
  await page.route("**/firmar/completado", (route) => route.fulfill({ body: "Firma confirmada" }));
  await finish.click();
  await expect(page.getByRole("alert")).toContainText("No se pudo confirmar");
  await expect(finish).toBeEnabled();
  await finish.click();
  await expect(finish).toBeDisabled();
  await expect(page.getByText("Procesando…")).toBeVisible();
  await finish.evaluate((button) => button.closest("form")?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(submissions).toBe(2);
  confirm();
  await expect(page.getByText("Firma confirmada")).toBeVisible();
});

test("completion confirmation reflects server-derived single and multi-recipient outcomes on desktop and mobile widths", async ({ page }) => {
  await page.route("http://signer.test/", (route) => route.fulfill({
    contentType: "text/html",
    body: '<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#f5f7fa}.signature-completion-page{padding:24px}.signature-completion-card{box-sizing:border-box;width:min(100%,680px);margin:auto;background:white;padding:24px;border:1px solid #dbe2ea;border-radius:16px;overflow-wrap:anywhere}.signature-completion-check{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:#e5f7ed;color:#087443}</style><div id="fixture"></div>',
  }));
  await page.goto("http://signer.test/");
  await page.addScriptTag({ content: bundle });
  const state = (input: Record<string, unknown>) => page.evaluate((value) => {
    (window as unknown as { completionFixture: (state: unknown) => void }).completionFixture(value);
  }, input);
  const card = page.locator(".signature-completion-card");
  await page.setViewportSize({ width: 320, height: 800 });
  await state({ documentStatus: "completed", finalized: true, activeParticipantCount: 1, completedParticipantCount: 1, finalization: "completed" });
  await expect(page.getByRole("heading", { name: "Documento firmado" })).toBeVisible();
  await expect(page.getByText("El documento ha sido firmado correctamente. Todas las firmas requeridas han sido completadas.")).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 320);
  await page.setViewportSize({ width: 1366, height: 900 });
  await state({ documentStatus: "partially_signed", finalized: false, activeParticipantCount: 2, completedParticipantCount: 1, finalization: "awaiting_signers" });
  await expect(page.getByRole("heading", { name: "Firma completada" })).toBeVisible();
  await expect(page.getByText("Tu participación fue completada correctamente. El documento continuará con los demás firmantes.")).toBeVisible();
  await expect(card).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 1366);
});
