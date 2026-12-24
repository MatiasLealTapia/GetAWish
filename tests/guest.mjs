import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(5000);
  const book = {
    admin: false,
    name: "Test",
    letter: "",
    categories: [],
    letters: [],
    tickets: [],
    claims: [
      {
        id: "1",
        idTicket: "01",
        status: "Confirmado",
        title: "Café & cine",
        created: "2026-12-24",
        date: "2027-01-19",
      },
    ],
    reminders: {
      phone: "56900000000",
      buttons: [
        { ticket: "", label: "Avisar", text: "¿{regalo}? 💕 {fecha}" },
        { ticket: "other", label: "Otro", text: "No" },
      ],
    },
  };
  await page.route("https://*.supabase.co/**", (r) => {
    const { op, payload } = r.request().postDataJSON();
    if (op === "letter_status")
      return r.fulfill({
        json: {
          total: book.letters.length,
          unread: book.letters.filter((l) => !l.openedAt).length,
        },
      });
    if (op === "open_letter")
      book.letters.find((l) => l.id === payload.id).openedAt ??=
        new Date().toISOString();
    return r.fulfill({
      json: r.request().url().endsWith("open_gift") ? { token: "mock" } : book,
    });
  });
  await page.clock.install();
  const base = "https://getawish.vercel.app/";
  if (!process.env.TEST_LIVE)
    await page.route(base + "**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/") return route.fulfill({ path: "dist/index.html" });
      if (path.startsWith("/assets/"))
        return route.fulfill({ path: "dist" + path });
      return route.abort();
    });
  await page.goto(base);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Abrir mi regalo");
  async function enter() {
    await page.locator("input[type=password]").fill("123456");
    await click("Descubrir mis regalos");
    await click("Canjes");
  }
  await enter();
  const links = page.locator("a[href^='https://wa.me/']");
  const target = new URL(await links.getAttribute("href"));
  assert.equal(target.pathname, "/56900000000");
  assert.equal(target.searchParams.get("text"), "¿Café & cine? 💕 19/01/2027");
  await page.goto(base);
  await enter();
  book.letters.push({
    id: "a",
    title: "Primera",
    body: "Una prueba",
    created: new Date().toISOString(),
    icon: "💌",
  });
  await page.clock.fastForward(31000);
  await click("Leer más tarde");
  await click("Cartas");
  await page.getByText("1 carta sin abrir").waitFor();
  await page.goto(base);
  await page.locator("input[type=password]").fill("123456");
  await click("Descubrir mis regalos");
  await click("Abrir ahora");
  await page.getByText("Una prueba").waitFor();
  await click("Cerrar");
  assert.ok(book.letters[0].openedAt);
  book.letters.push(
    ...["b", "c"].map((id) => ({ ...book.letters[0], id, openedAt: null })),
  );
  await page.clock.fastForward(31000);
  await click("Abrir mi buzón");
  await page.getByText("2 cartas sin abrir").waitFor();
  await page.clock.fastForward(3600001);
  await page.locator("input[type=password]").waitFor();
  console.log("WhatsApp, new scan and hourly expiry OK");
} finally {
  await browser.close();
}
