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
  await click("Ordenar tickets");
  await page.getByLabel("Posición de Cena para dos").selectOption("1");
  await click("Guardar orden");
  await page.locator(".ticket").first().getByText("Cena para dos").waitFor();
  const ticketColor = (hasText) => page.locator(".ticket").filter({ hasText })
    .evaluate(el => el.style.getPropertyValue("--tone"));
  const picnicColor = await ticketColor("Pícnic al atardecer");
  assert.ok(picnicColor);
  await click("Vista previa");
  assert.equal(await ticketColor("Regalo secreto"), picnicColor);
  await page.locator(".ticket").first().getByText("Cena para dos").waitFor();
  await click("Volver a Gestionar");
  await click("Confirmar");
  await click("Marcar entregado");
  await page.reload();
  await click("Canjes");
  await page.getByText(/Entregado/).waitFor();
  await click("Gestionar");
  await page.locator(".ticket").filter({ hasText: "Cena para dos" }).click();
  assert.ok(
    await page.getByRole("button", { name: "Eliminar ticket" }).isDisabled(),
  );
  await click("Cerrar");
  page.once("dialog", (dialog) => dialog.dismiss());
  await click("Quitar canje");
  page.once("dialog", (dialog) => dialog.accept());
  await click("Quitar canje");
  const dinner = page.locator(".ticket").filter({ hasText: "Cena para dos" });
  await dinner.getByText("1 uso disponible").waitFor();
  await dinner.click();
  page.once("dialog", (dialog) => dialog.accept());
  await click("Eliminar ticket");
  await dinner.waitFor({ state: "detached" });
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
  await click("Cerrar");
  await click("Categorías");
  assert.ok(
    await page.getByRole("button", { name: "Eliminar" }).first().isDisabled(),
  );
  await click("Crear categoría");
  await page.getByLabel("Nombre de categoría").fill("Dulces");
  await click("Guardar categoría");
  await page.getByText("Dulces", { exact: true }).waitFor();
  await click("Cerrar");
  await click("Crear ticket");
  await page.getByLabel("Título", { exact: true }).fill("Postre");
  await page.getByLabel("Descripción").fill("Para compartir");
  await page.locator("[name=category]").selectOption("Dulces");
  await page.getByText("Elegir icono").click();
  await click("pastel");
  await click("Color #D6E9E1");
  await click("Guardar ticket");
  await page
    .locator(".ticket")
    .filter({ hasText: "Postre" })
    .getByText("🍰")
    .waitFor();
  await click("Cartas");
  await click("Escribir carta");
  await page.getByLabel("Título de la carta").fill("Para ti hoy");
  await page.getByLabel("Tu carta").fill("Una carta de prueba");
  await page.locator("input[type=file]").setInputFiles("dist/test-qr.png");
  await page.getByAltText("Foto adjunta").waitFor();
  await click("Revisar carta");
  await click("Enviar carta");
  await page.reload();
  await click("Gestionar");
  await click("Vista previa");
  await click("Leer más tarde");
  await click("Cartas");
  await page.getByText("Para ti hoy").click();
  await page.getByAltText("Foto de la carta").waitFor();
  assert.equal(await page.getByText("Escribir carta").count(), 0);
  await click("Cerrar");
  await click("Volver a Gestionar");
  await click("Cartas");
  await page.getByText("Sin abrir", { exact: true }).waitFor();
  console.log("UI OK");
} finally {
  await browser.close();
}
