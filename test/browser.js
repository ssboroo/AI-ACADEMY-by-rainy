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
  await has("1/770");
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
  await has("Төгсөлтийн төсөл");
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
  await visit("course/21");
  await p.locator(".projectLink").click();
  await p.waitForSelector(".project textarea");
  await visit("lesson/12-4");
  await p.waitForSelector(".study");
  await has(lessons.find((l) => l.id === "12-4").title);
  await click("Дасгал хийх");
  const applied = lessons.find((l) => l.id === "12-4");
  for (const step of applied.steps)
    await p.locator(".choice").filter({ hasText: step }).click();
  await click("Өөрийгөө шалгах");
  await has(applied.context);
  await p.locator(".choice").filter({ hasText: applied.correct }).click();
  await has("Хичээл дууслаа");
  await visit("course/4");
  await p.locator(".extraLesson").click();
  const extra = lessons.find((l) => l.id === "4-61");
  await has(extra.title);
  await has(extra.example);
  await p.locator(".practice .criterion input").first().check();
  await click("Дасгал хийх");
  for (const step of extra.steps)
    await p.locator(".choice").filter({ hasText: step }).click();
  const numeric = p.getByLabel("Тооцооны хариу");
  const grade = p.getByRole("button", { name: "Өөрийгөө шалгах" });
  assert.ok(await grade.isDisabled());
  for (const value of ["", "100", "1200"]) {
    await numeric.fill(value);
    await click("Хариугаа шалгах");
    assert.ok(await grade.isDisabled());
  }
  await p.getByText("Бодолтыг харах", { exact: true }).click();
  await has(extra.challenge.explanation);
  await numeric.fill("1 080");
  await click("Хариугаа шалгах");
  await grade.click();
  assert.equal(await p.locator(".choice").count(), 3);
  for (const [i, opt] of [extra.wrong, extra.challenge.alternative].entries()) {
    await p.locator(".choice").filter({ hasText: opt }).click();
    await p
      .locator(".advice")
      .filter({ hasText: extra.challenge.feedback[i] })
      .waitFor();
  }
  await p.locator(".choice").filter({ hasText: extra.correct }).click();
  await has("Хичээл дууслаа");
  await visit("lesson/4-32");
  await p.waitForSelector(".study canvas");
  await p.waitForFunction(() => document.querySelector("canvas")?.width > 300);
  await p.locator(".sceneControls input").nth(2).focus();
  await p.keyboard.press("Home");
  await p.keyboard.press("ArrowRight");
  await p
    .locator(".sceneControls input")
    .nth(2)
    .evaluate((i) => {
      i.valueAsNumber = 60;
      i.dispatchEvent(new Event("input", { bubbles: true }));
    });
  await p.waitForSelector(".goalDone");
  await p.locator(".notes summary").click();
  await p.fill(".notes textarea", "Дээвэр илүү харагдана");
  await p.reload();
  await p.locator(".notes summary").click();
  assert.equal(
    await p.locator(".notes textarea").inputValue(),
    "Дээвэр илүү харагдана",
  );
  await visit("course/10");
  await p.locator(".modules summary").last().click();
  await p.locator(".modules details").last().locator(".rowbtn").last().click();
  await has(lessons.find((l) => l.id === "10-50").title);
  await visit("course/10");
  await p.locator(".projectLink").click();
  await p.fill(".project textarea", "Номын сангийн жишээ");
  await p.locator(".criterion input").first().check();
  await p.reload();
  await p.waitForSelector(".project textarea");
  assert.equal(
    await p.locator(".project textarea").inputValue(),
    "Номын сангийн жишээ",
  );
  assert.equal(await p.locator(".criterion input:checked").count(), 1);
  const download = p.waitForEvent("download");
  await click("Төслөө татах");
  assert.equal((await download).suggestedFilename(), "Rainy-project-11.txt");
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
      "lesson/4-32",
      "lesson/5-81",
      "project/4",
      "course/15",
      "lesson/17-20",
      "project/21",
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
    "PASS: guest, quiz retry, signup, progress sync, permissions, labs, offline, projects, notes, 60 responsive checks",
  );
} catch (e) {
  console.log("Browser scenario failed at", p.url());
  throw e;
} finally {
  await b.close();
  server.close();
  db.close();
}
