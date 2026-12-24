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
  await click("WhatsApp");
  await page.locator("input[type=tel]").fill("+56 9 0000 0000");
  await page.getByLabel("Título del botón").fill("¿Vamos?");
  await page
    .getByLabel("Mensaje de WhatsApp")
    .fill("Amor 💕 {regalo} · {fecha}");
  await click("Añadir botón");
  await page.getByLabel("Título del botón").last().fill("Otro");
  await page.getByLabel("Mensaje de WhatsApp").last().fill("Te quiero");
  await click("Guardar recordatorios");
  const stored = await page.evaluate(() => localStorage.getItem("wish-v1"));
  await click("Vista previa");
  assert.equal(await page.getByText("Crear ticket").count(), 0);
  await page.getByText("Noche de cine", { exact: true }).click();
  await click("Confirmar canje");
  await click("Ver mis canjes");
  await page.getByText("Noche de cine", { exact: true }).waitFor();
  await page.getByText("¿Vamos?").click();
  await page.getByText("Amor 💕 Noche de cine · fecha por acordar").waitFor();
  assert.equal(await page.locator('a[href*="wa.me"]').count(), 0);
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
