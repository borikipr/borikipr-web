import { expect,test,type Page } from "@playwright/test";
import { mkdir,writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument,StandardFonts } from "pdf-lib";

const enabled=process.env.E2E_SIGNING_ADMIN_QA==="1";
const fixture=path.resolve("tmp/signatures/phase3a-productization.pdf");
const artifacts=path.resolve("tmp/admin-ux-artifacts/phase3a");

function futureExpiryDate() {
  return new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0,10);
}

async function chooseBrokerWhenRequired(page: Page) {
  const broker = page.getByRole("combobox", { name: "Corredor(a) firmante" });
  if (await broker.count()) await broker.selectOption({ index: 1 });
}

async function login(page:Page){
  await page.goto("/admin/login");
  await page.getByLabel("Usuario").fill(process.env.E2E_ADMIN_USERNAME||"synthetic-signing-admin");
  await page.getByLabel(/Contrase/).fill(process.env.E2E_SIGNING_ADMIN_PASSWORD||"");
  await Promise.all([page.waitForURL((url)=>url.pathname==="/admin",{timeout:60_000}),page.getByRole("button",{name:"Entrar"}).click()]);
}

async function createDraft(page:Page,title:string){
  await page.goto("/admin/signatures/nuevo");
  await page.getByLabel(/T.tulo interno/).fill(title);
  await page.getByLabel(/Tipo de documento/).fill("ordinary_brokerage_agreement");
  await page.getByLabel("Forma de firma").selectOption("grouped");
  await page.getByLabel(/Fecha de expiraci.n/).fill(futureExpiryDate());
  await page.getByRole("checkbox",{name:/Requiere firma de corredor/}).check();
  await chooseBrokerWhenRequired(page);
  await page.getByLabel(/Arrastra tu PDF aqu/i).setInputFiles(fixture);
  const [response]=await Promise.all([
    page.waitForResponse((item)=>item.url().endsWith("/api/admin/signatures/drafts")&&item.request().method()==="POST",{timeout:120_000}),
    page.getByRole("button",{name:"Guardar y continuar"}).click(),
  ]);
  expect(response.status()).toBe(201);
  const created=await response.json() as {documentId:string};
  await page.goto(`/admin/signatures/${created.documentId}`,{waitUntil:"domcontentloaded"});
  await expect(page).toHaveURL(new RegExp(`/admin/signatures/${created.documentId}$`));
  return created.documentId;
}

async function addRecipient(page:Page,input:{name:string;email:string;role:string;group:string}){
  const form=page.locator("form").filter({has:page.getByRole("button",{name:"Añadir destinatario"})});
  await form.getByLabel("Nombre").fill(input.name);await form.getByLabel("Correo").fill(input.email);
  await form.getByLabel("Rol").fill(input.role);await form.getByLabel("Grupo de firma").fill(input.group);
  await form.getByRole("button",{name:"Añadir destinatario"}).click();
  await expect(page.getByText(input.email,{exact:true})).toBeVisible({timeout:60_000});
}

async function selectFieldOwner(owner:ReturnType<Page["getByLabel"]>,name:string){
  const value=await owner.locator("option").evaluateAll((options:HTMLOptionElement[],needle:string)=>
    options.find((option)=>option.textContent?.includes(needle))?.value??"",name);
  expect(value).not.toBe("");
  await owner.selectOption(value);
}

test.describe("Phase 3A Borikí Sign product workflow",()=>{
  test.skip(!enabled,"Requires the disposable isolated signing Admin runtime.");
  test.describe.configure({mode:"serial",timeout:600_000});
  test.beforeAll(async()=>{
    const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica);
    for(let index=0;index<2;index++){const page=pdf.addPage([612,792]);page.drawText(`BORIKI SIGN PHASE 3A SYNTHETIC PAGE ${index+1}`,{x:54,y:730,size:14,font});}
    await mkdir(path.dirname(fixture),{recursive:true});await mkdir(artifacts,{recursive:true});
    await writeFile(fixture,await pdf.save({useObjectStreams:false}));
  });
  test.beforeEach(async({page})=>{page.setDefaultTimeout(15_000);await login(page);});

  test("desktop prepares grouped routing, broker final fields, template and identity-free reuse",async({page},testInfo)=>{
    test.skip(testInfo.project.name!=="desktop-chromium","Desktop workflow runs once.");
    const title=`TEST Phase 3A product workflow ${Date.now()} ${testInfo.project.name}`;await createDraft(page,title);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button",{name:"Destinatarios",exact:true}).click();
    await expect(page.getByRole("heading",{name:"2. Destinatarios"})).toBeVisible();
    await expect(page.getByText("Corredora · Firma final")).toBeVisible();
    await expect(page.getByRole("button",{name:"Eliminar destinatario"})).toHaveCount(0);
    await addRecipient(page,{name:"Parte Compradora Sintética",email:"phase3a-buyer@example.test",role:"Parte Compradora",group:"1"});
    await addRecipient(page,{name:"Parte Vendedora Sintética",email:"phase3a-seller@example.test",role:"Parte Vendedora",group:"2"});
    await page.getByRole("button",{name:"Campos",exact:true}).click();
    const owner=page.getByLabel("Campos para");
    await selectFieldOwner(owner,"Parte Compradora Sintética");await page.getByRole("button",{name:"Firma",exact:true}).click();
    await selectFieldOwner(owner,"Parte Vendedora Sintética");await page.getByRole("button",{name:"Texto",exact:true}).click();
    await selectFieldOwner(owner,"Parte Vendedora Sintética");await page.getByRole("button",{name:"Fecha de firma",exact:true}).click();
    await page.screenshot({fullPage:true,path:path.join(artifacts,"phase3a-editor-desktop.png")});
    await page.getByRole("button",{name:"Revisar",exact:true}).last().click();
    await page.goto("/admin/signatures?view=drafts");
    const sourceCard=page.locator("article.signature-document-row").filter({hasText:title});
    await sourceCard.getByRole("button",{name:"Acciones"}).click();
    await page.getByRole("menuitem",{name:"Guardar como plantilla"}).click();
    const templateDialog=page.getByRole("dialog",{name:"Guardar como plantilla"});
    const templateName = `Plantilla ${title}`;
    await templateDialog.getByLabel("Nombre").fill(templateName);
    await templateDialog.getByRole("button",{name:"Guardar plantilla"}).click();await expect(templateDialog.getByText(/Plantilla guardada/)).toBeVisible();
    await page.goto("/admin/signatures/plantillas");await expect(page.getByText("Plantilla Phase 3A sintética",{exact:true}).first()).toBeVisible();
    await page.locator("article").filter({ has: page.getByRole("heading", { name: templateName, exact: true }) }).getByRole("link",{name:"Usar plantilla"}).click();
    await expect(page.getByText(/no reutiliza personas, firmas ni accesos/)).toBeVisible();
    await expect(page.getByText("phase3a-buyer@example.test")).toHaveCount(0);
    await page.screenshot({fullPage:true,path:path.join(artifacts,"phase3a-template-use-desktop.png")});
    await page.getByLabel("Expira").fill(`${futureExpiryDate()}T12:00`);
    const names=page.locator('input[name^="name:"]');const emails=page.locator('input[name^="email:"]');
    await names.nth(0).fill("Nueva Parte Compradora");await emails.nth(0).fill("phase3a-new-buyer@example.test");
    await names.nth(1).fill("Nueva Parte Vendedora");await emails.nth(1).fill("phase3a-new-seller@example.test");
    await chooseBrokerWhenRequired(page);
    await page.getByRole("button",{name:"Crear solicitud desde plantilla"}).click();
    await page.waitForURL(/\/admin\/signatures\/[0-9a-f-]+$/,{timeout:120_000});await page.waitForLoadState("networkidle");
    await page.getByRole("button",{name:"Destinatarios",exact:true}).click();
    await expect(page.getByRole("heading",{name:"Nueva Parte Compradora",exact:true})).toBeVisible();await expect(page.getByText("Corredora · Firma final").first()).toBeVisible();
  });

  test("mobile signing home, setup, wizard and template surfaces remain intentional",async({page},testInfo)=>{
    test.skip(testInfo.project.name!=="mobile-chromium","Mobile workflow runs once.");
    for(const width of [360,390,412]){
      await page.setViewportSize({width,height:915});await page.goto("/admin/signatures");
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBe(0);
      await expect(page.getByRole("link",{name:"Nuevo documento"}).first()).toBeVisible();
      await page.goto("/admin/signatures/nuevo");await expect(page.getByRole("link",{name:/Usar plantilla/})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBe(0);
      if(width===390)await page.screenshot({fullPage:true,path:path.join(artifacts,"phase3a-new-request-mobile.png")});
    }
  });
});
