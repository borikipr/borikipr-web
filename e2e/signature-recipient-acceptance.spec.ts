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
