import { expect, test } from "@playwright/test";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const local = base && secret && process.env.E2E_PROPERTY_BROCHURE_FIXTURE === "1" &&
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname);

test.skip(!local, "Requiere la base desechable de Propiedades y una sesión sintética.");
test.setTimeout(100000);

test.beforeEach(async ({ context }) => {
  await context.addCookies([{
    name: "boriki_admin_session", url: base!,
    value: signAdminSessionPayload({
      adminId: "10000000-0000-4000-8000-000000000001", username: "property-fixture",
      sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600,
    }, secret!),
  }]);
});

const photo = (index: number) => ({
  name: `foto${index}.jpg`, mimeType: "image/jpeg",
  buffer: Buffer.from([255,216,255,index,255,217]),
});

test("lote parcial conserva texto, orden, portada y reintenta solo el error", async ({ page }) => {
  const calls: number[] = [];
  await page.route("**/api/admin/upload", route => {
    const number = Number(route.request().postDataBuffer()?.toString().match(/foto(\d+)\.jpg/)?.[1]);
    calls.push(number);
    return calls.length === 2
      ? route.fulfill({ status: 413, body: "Request Entity Too Large" })
      : route.fulfill({ json: { ok: true, urls: ["https://img.borikipr.com/propiedades/" + number + ".jpg"] } });
  });
  await page.route("**/_next/image**", route => route.abort());
  await page.goto("/admin/propiedades/nueva");
  const title = page.locator('[name="titulo"]');
  await title.fill("Borrador local");
  const input = page.getByLabel("Archivos multimedia", { exact: true });
  await input.setInputFiles(Array.from({length:11}, (_,i) => photo(i)));
  await expect(page.getByText("Selecciona hasta 10 archivos.")).toBeVisible();
  await input.setInputFiles([photo(1),photo(2),photo(3)]);
  await page.getByRole("button",{ name:"Añadir (3)" }).click();
  await expect(page.getByText(/rechazó la carga/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Crear propiedad"})).toBeDisabled();
  await page.getByRole("button",{name:"Reintentar pendientes"}).click();
  await expect(page.locator('[name="imagenes"]')).toHaveValue(/1\.jpg, .*2\.jpg, .*3\.jpg/);
  await expect(title).toHaveValue("Borrador local");
  expect(calls).toEqual([1,2,3,2]);
  await page.getByRole("button",{name:"Acciones del archivo 2"}).click();
  await page.getByRole("menuitem",{name:"Usar como portada"}).click();
  await expect(page.locator('[name="imagenes"]')).toHaveValue(/2\.jpg, .*1\.jpg, .*3\.jpg/);
  await page.getByRole("button",{name:"Acciones del archivo 3"}).click();
  await page.getByRole("menuitem",{name:"Quitar archivo"}).click();
  await expect(page.locator('[name="imagenes"]')).not.toHaveValue(/3\.jpg/);
});

test("testimonio conserva la foto anterior al fallar el reemplazo", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/admin/upload", route => ++calls === 2 ? route.abort() :
    route.fulfill({ json: { ok: true, urls: ["https://img.borikipr.com/testimonios/" + calls + ".jpg"] } }));
  await page.route("**/_next/image**", route => route.abort());
  await page.goto("/admin/testimonios/nuevo");
  await page.locator('[name="texto"]').fill("Texto de prueba");
  const url = page.locator('[name="foto_url"]');
  for (const i of [1,2]) {
    await page.getByLabel("Archivo multimedia",{exact:true}).setInputFiles(photo(i));
    await page.getByRole("button",{ name:"Añadir (1)" }).click();
    if (i === 2) await expect(page.getByText(/conexión se interrumpió/)).toBeVisible();
    await expect(url).toHaveValue(/1\.jpg/);
  }
  await page.getByRole("button",{name:"Reintentar pendientes"}).click();
  await expect(url).toHaveValue(/3\.jpg/);
  await expect(page.locator('[name="texto"]')).toHaveValue("Texto de prueba");
});

test("sin sesión no se puede firmar", async ({ request }) => {
  const response = await request.post("/api/admin/upload", {
    headers: { Origin: base! }, multipart: { purpose: "property", action: "sign" },
  });
  expect([401,403]).toContain(response.status());
});

test("alta, edición, confirmación y baja de un testimonio sintético", async ({ page }) => {
  const name = "Prueba local " + crypto.randomUUID().slice(0,8);
  await page.goto("/admin/testimonios/nuevo");
  await page.locator('[name="nombre"]').fill(name);
  await page.locator('[name="texto"]').fill("Texto local para revisar las acciones del administrador.");
  await page.getByRole("button", { name:"Crear testimonio" }).click();
  const row = page.getByRole("article").filter({ hasText: name });
  await row.getByRole("link", { name:"Editar" }).click();
  await page.locator('[name="texto"]').fill("Testimonio editado en el entorno aislado.");
  await page.getByRole("button", { name:"Guardar cambios" }).click();
  await expect(row).toContainText("Testimonio editado", { timeout: 25000 });
  const trigger = row.getByRole("button", { name:"Acciones de " + name });
  for (const cancel of [true,false]) {
    await trigger.click();
    await page.getByRole("menuitem", { name:"Eliminar" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button",{name:"Cancelar"})).toBeFocused();
    if (cancel) {
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
    } else {
      await dialog.getByRole("button",{name:"Eliminar testimonio"}).click();
    }
  }
  await expect(page.getByText("Testimonio eliminado correctamente.")).toBeVisible({ timeout: 25000 });
  await expect(row).toHaveCount(0);
});
