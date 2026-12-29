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
const click = (t) =>
  p.getByRole("button", { name: t, exact: true }).first().click();
const has = (t) => p.getByText(t, { exact: true }).first().waitFor();
const visit = async (path) => {
  await p.goto(origin + "/#" + path);
  await p.waitForSelector("main");
};
try {
  await visit("home");
  await click("Түвшин сонгох");
  await p.locator(".levelChoice").first().click();
  await has("Хулгана ба товшилт");
  await p.reload();
  await click("Суурь түвшин");
  await p.locator(".levelChoice").nth(1).click();
  await has("Хиймэл оюун гэж юу вэ?");
  await click("Хичээл эхлэх");
  await click("Жишээ үзэх");
  await has(lessons[10].example);
  await p.fill(".practice textarea", "Дасгал");
  await click("Жишиг хариутай тулгах");
  await has(lessons[10].solution);
  await click("Дасгал хийх");
  const l = lessons.find((x) => x.id === "1-0");
  await p.locator(".choice").first().click();
  await p.waitForSelector(".bad");
  for (const step of l.steps)
    await p.locator(".choice").filter({ hasText: step }).click();
  await click("Өөрийгөө шалгах");
  await p.locator(".choice").filter({ hasText: l.wrong }).click();
  await p.locator(".choice").filter({ hasText: l.correct }).click();
  await has("Хичээл дууслаа");
  await p.reload();
  await visit("home");
  await has("1/326");
  await visit("home");
  await p.locator(".card .save").first().click();
  await visit("saved");
  await p.waitForSelector(".card");
  await click("Хайх");
  await p.locator("dialog input").fill("prompt gej yu ve");
  await p.locator("dialog .rowbtn").first().click();
  await p.waitForSelector(".study");
  await click("Нэвтрэх");
  await click("Бүртгүүлэх");
  await p.fill("input[name=name]", "test.boroo@gmail.com");
  await p.fill("input[name=display]", "Бороо");
  await p.fill("input[name=password]", "for-test-only");
  await p.locator("dialog form").evaluate((el) => el.requestSubmit());
  await click("Хадгаллаа");
  await visit("account");
  await click("Зочны ахиц нэмэх");
  await has("Ахиц нэмэгдлээ.");
  await visit("home");
  await click("Түвшин сонгох");
  await p.locator(".levelChoice").last().click();
  await has("Хуудасны бүтэц");
  await p.reload();
  await has("Ахисан түвшин");
  await visit("lesson/3-0");
  await click("Багц үзэх");
  await has("Сургалтын эрх");
  db.exec("UPDATE users SET admin=1");
  await p.reload();
  await visit("admin");
  await p.waitForSelector("textarea");
  await visit("lesson/3-0");
  await click("Лабораторид турших");
  await p.locator("select").first().selectOption("2");
  await p.waitForSelector("[lang=en]");
  await visit("lab/sim");
  for (const title of ["Upload", "Prompt", "Generate", "Download"])
    await click(title);
  await has("Дахин оролдох");
  await visit("lab/scene");
  await p.waitForFunction(() => document.querySelector("canvas")?.width > 300);
  await click("Ойртох");
  await click("Турших");
  await p.waitForFunction(
    () => document.querySelectorAll("input[type=range]")[3]?.value < 12,
  );
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await has("Офлайн горим · Үнэгүй хичээлүүдийг зочноор үзэж байна.");
  await p.context().setOffline(false);
  await p.reload();
  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 835 });
    for (const route of [
      "home",
      "courses",
      "course/1",
      "lesson/1-0",
      "plans",
      "lab/prompt",
      "progress",
      "words",
      "account",
    ]) {
      await visit(route);
      await p.waitForTimeout(70);
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(
        overflow,
        0,
        route + " at " + width + "px overflows by " + overflow,
      );
    }
  }
  assert.deepEqual(issues, []);
  console.log(
    "PASS: guest, quiz retry, signup, progress sync, permissions, labs, offline, 36 responsive checks",
  );
} catch (e) {
  console.log("Browser scenario failed at", p.url());
  throw e;
} finally {
  await b.close();
  server.close();
  db.close();
}

