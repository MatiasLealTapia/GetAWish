import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PDFDocument } from "pdf-lib";
import { unzipSync } from "fflate";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(10000);
  const letters = [
    {
      title: "Una pequeña sorpresa",
      icon: "Amor",
      body: "Mi vida,\n\nHoy te escribo porque vi algo que me recordó a ti. Y quería contártelo. 💕",
      hasPhoto: true,
      photo:
        "data:image/png;base64," +
        fs.readFileSync("dist/test-qr.png").toString("base64"),
    },
    {
      title: "Un día para recordar",
      icon: "💌",
      body: "Una tarde de café, risas y sueños.\n".repeat(78) + "Fin.",
    },
  ].map((l, i) => ({ ...l, id: String(i), created: "2026-12-24T21:30:00Z" }));
  const book = {
    admin: true,
    tickets: [],
    claims: [],
    categories: [],
    letters,
  };
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  if (process.env.TEST_LIVE) {
    await page.route("https://*.supabase.co/**", (r) =>
      r.fulfill({
        json: r.request().url().includes("/auth/")
          ? {
              access_token: "mock",
              refresh_token: "mock",
              expires_in: 3600,
              token_type: "bearer",
              user: { id: "demo" },
            }
          : book,
      }),
    );
    await page.goto("https://getawish.vercel.app/admin");
    await page.locator("input[type=email]").fill("test@example.org");
    await page.locator("input[type=password]").fill("sample");
    await click("Entrar");
  } else {
    await page.goto(new URL("../demo.html", import.meta.url).href);
    await page.evaluate((b) => {
      localStorage.setItem("wish-v1", JSON.stringify(b));
      sessionStorage.setItem("open", "yes");
    }, book);
    await page.reload();
  }
  await click("Cartas");
  for (const [i, l] of letters.entries()) {
    await page.getByText(l.title).click();
    for (const fmt of ["PDF", "PNG", "JPG"]) {
      const wait = page.waitForEvent("download");
      await click(fmt);
      const dl = await wait;
      const ext = i && fmt !== "PDF" ? "zip" : fmt.toLowerCase();
      assert.ok(dl.suggestedFilename().endsWith("." + ext));
      const path = "dist/sample" + i + fmt + "." + ext;
      await dl.saveAs(path);
      const bytes = fs.readFileSync(path);
      if (fmt === "PDF") {
        const pdf = await PDFDocument.load(bytes);
        assert.equal(pdf.getPageCount(), i ? 4 : 1);
        assert.deepEqual(pdf.getPage(0).getSize(), { width: 288, height: 432 });
      } else {
        const files = i ? Object.values(unzipSync(bytes)) : [bytes];
        assert.equal(files.length, i ? 4 : 1);
        for (const data of files)
          assert.equal(data[0], fmt === "PNG" ? 137 : 255);
      }
    }
    await click("Cerrar");
  }
  console.log("6 exports OK");
} finally {
  await browser.close();
}
