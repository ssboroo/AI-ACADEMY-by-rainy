import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { academy } from "../server/index.js";
import { lessons } from "../server/content.js";
const port = 3147,
  origin = "http://127.0.0.1:" + port;
const { app, db } = academy({ DB_PATH: ":memory:", PUBLIC_ORIGIN: origin });
const server = app.listen(port, "127.0.0.1");
await once(server, "listening");
const config = process.env.BROWSER_CONFIG
  ? JSON.parse(process.env.BROWSER_CONFIG)
  : {};
const b = await chromium.launch(config);
const p = await b.newPage();
p.setDefaultTimeout(16000);
const issues = [];
p.on("pageerror", (e) => issues.push(e.message));
p.on("request", (r) => {
  if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origin)
    issues.push("external");
});
const click = (name) =>
  p.getByRole("button", { name, exact: true }).click({ timeout: 12000 });
const next = () => click("Үргэлжлүүлэх");
try {
  await p.setViewportSize({ width: 360, height: 800 });
  await p.goto(origin);
  await p.locator(".frontStart").waitFor();
  assert.equal(await p.locator(".poi").count(), 4);
  await p.locator(".isle img").evaluate((img) => img.decode());
  assert.equal(await p.locator(".worldDock a").count(), 4);
  assert.equal(
    await p.locator(".frontHead .logo img").getAttribute("src"),
    "/mark.svg",
  );
  assert.equal(await p.locator(".frontPaths li").count(), 4);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.locator(".frontStart").click();
  await p
    .getByRole("heading", { name: "ChatGPT-ээс анх удаа асуух" })
    .waitFor();
  await p.goto(origin + "/#levels");
  await p.getByRole("heading", { name: "Сургалтын хөтөлбөр" }).waitFor();
  await p.goto(origin + "/#courses");
  await p.locator(".startTiles .atlas").first().waitFor();
  assert.equal(await p.locator(".startTiles .atlas").count(), 4);
  await click("Rainy багшийн дараагийн зөвлөгөө");
  await p.getByText(/Хоёр өдрийн аялал хамт/).waitFor();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.goto(origin + "/#rainy/1/0");
  await p.locator(".artList .coverArt").first().waitFor();
  assert.equal(await p.locator(".artList .coverArt").count(), 10);
  await p.goto(origin + "/#courses");
  await click("AI-д ойлгомжтой хүсэлт бичих");
  await click("Булганы органик зөгийн бал · 250 г");
  await p.getByText(/Дахин бодоод/).waitFor();
  await p.getByRole("searchbox").fill("Excel");
  await p.getByText(/төсөл олдлоо/).waitFor();
  await p.goto(origin + "/#rainy/0/0/0");
  await next();
  await click("2. Хайх");
  assert.ok(
    await p
      .locator(".screen3")
      .innerText()
      .then((s) => s.includes("аялал.pdf")),
  );
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await next();
  await next();
  for (const a of lessons[0].steps) await click(a);
  await next();
  await click(lessons[0].wrong);
  await p
    .locator("textarea")
    .first()
    .fill("Татсан файлуудын хавтсыг нээж аялал.pdf файлыг нэрээр нь хайлаа.");
  await p
    .locator("textarea")
    .last()
    .fill("Файлын нэр болон өргөтгөлийг шалгалаа.");
  await next();
  for (const box of await p.getByRole("checkbox").all()) await box.check();
  await next();
  await click(lessons[0].correct);
  await click("Бүтээлээ хадгалах");
  await p.getByText("Дараагийн хичээл").click({ timeout: 3000 });
  await p.goto(origin + "/#rainy/3/0");
  await p.getByText("Pro эрхийн мэдээлэл").waitFor({ timeout: 4000 });
  await click("Нэвтрэх");
  await p.getByRole("dialog").waitFor({ timeout: 3000 });
  await p.getByRole("button", { name: "Бүртгүүлэх", exact: true }).click();
  await p.locator("#signName").fill("student@example.com");
  await p.locator("#signDisplay").waitFor();
  await p.keyboard.press("Escape");
  await click("Цэс");
  await click("Цэс хаах");
  await click("Хичээл хайх");
  await p.getByRole("dialog").getByRole("searchbox").fill("Excel");
  await p.locator(".finder .results a").first().click();
  await p.setViewportSize({ width: 1320, height: 800 });
  await click("Нэвтрэх");
  await click("Нууц үг мартсан уу?");
  await p.locator("#signCode").waitFor();
  assert.deepEqual(issues, []);
} catch (e) {
  console.log(issues, (await p.locator("body").innerText()).slice(0, 500));
  throw e;
} finally {
  await b.close();
  server.close();
  db.close();
}
