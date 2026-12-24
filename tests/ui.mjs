import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(5000);
  page.on("pageerror", console.error);
  await page.goto(new URL("../demo.html", import.meta.url).href);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Abrir mi regalo");
  await page.locator(".ticket").first().waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
  await page.waitForTimeout(600);
  await page.screenshot({ path: "dist/mobile.png" });
  await page.getByText("Cena para dos").click();
  await click("Confirmar canje");
  await click("Ver mis canjes");
  await click("Gestionar");
  await click("Confirmar");
  await click("Marcar entregado");
  await page.reload();
  await click("Canjes");
  await page.getByText(/Entregado/).waitFor();
  await click("Gestionar");
  const stored = await page.evaluate(() => localStorage.getItem("wish-v1"));
  await click("Vista previa");
  assert.equal(await page.getByText("Crear ticket").count(), 0);
  await page.getByText("Noche de cine").click();
  await click("Confirmar canje");
  await click("Ver mis canjes");
  await page.getByText("Noche de cine").waitFor();
  await click("Volver a Gestionar");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("wish-v1")),
    stored,
  );
  await click("Crear ticket");
  await page.getByLabel("Título").fill("Paseo");
  await page.getByLabel("Descripción").fill("Vamos al parque");
  await click("Guardar ticket");
  await page.getByText("Paseo", { exact: true }).waitFor();
  await click("Generar QR");
  const result = page.waitForEvent("download");
  await click("Descargar PNG");
  const file = await result;
  assert.equal(file.suggestedFilename(), "GetAWish-QR.png");
  await file.saveAs("dist/test-qr.png");
  assert.equal(await page.locator("canvas").evaluate((el) => el.width), 1200);
  console.log("UI OK");
} finally {
  await browser.close();
}
