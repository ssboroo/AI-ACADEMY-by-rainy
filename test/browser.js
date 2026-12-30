import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { academy } from "../server/index.js";
import { lessons } from "../server/content.js";
import { toolbook } from "../server/tools.js";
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
const network = [];
const sentinel = "rainy-local-only-315";
p.context().on("request", (r) => {
  if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origin)
    network.push(new URL(r.url()).origin);
  if (r.postData()?.includes(sentinel) || r.url().includes(sentinel))
    issues.push("workbook text left the browser");
});
await p
  .context()
  .route(/^https?:\/\//, (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
p.on("pageerror", (e) => issues.push(e.message));
const click = (t) =>
  p.getByRole("button", { name: t, exact: true }).first().click();
const has = (t) => p.getByText(t, { exact: true }).first().waitFor();
// A lesson title can also appear in the dashboard and the left-hand syllabus.
// Wait for the route that React rendered, not just the browser hash.
const rendered = (path) =>
  p.locator('main[data-route="' + path + '"]').waitFor();
const visit = async (path) => {
  await p.goto(origin + "/#" + path);
  await rendered(path);
};
try {
  await visit("home");
  await has("AI ашиглаж сурах зам");
  assert.equal(await p.locator(".routeSteps button").count(), 5);
  await p.locator(".routeList a").first().click();
  await rendered("lesson/0-0/path");
  await has("Анхны зурвасаа илгээх");
  assert.ok(p.url().endsWith("#lesson/0-0/path"));
  assert.equal(await p.locator(".stepRail button").count(), 7);
  await click("Дараагийн алхам");
  await has("Эхлэхийн өмнө");
  assert.equal(await p.locator('.studio a[href^="http"]').count(), 0);
  await click("Хэрэгслийн заавар");
  await has("Бүртгүүлж нэвтрэх");
  assert.equal(
    await p.locator('.studio a[target="_blank"]').getAttribute("href"),
    "https://chatgpt.com/",
  );
  await click("Дараагийн алхам");
  await p.locator(".studioPage ol").waitFor();
  assert.equal(await p.locator(".studioPage ol li").count(), 3);
  await click("Rainy дотор");
  await p
    .locator(".trialSteps button")
    .filter({ hasText: toolbook.chat.clicks[2] })
    .click();
  await p
    .locator(".trialSteps + div [role=status]")
    .filter({ hasText: "арай эрт" })
    .waitFor();
  for (const instruction of toolbook.chat.clicks)
    await p
      .locator(".trialSteps button")
      .filter({ hasText: instruction })
      .click();
  await has("Дараалал зөв боллоо. Одоо хүсэлтээ туршаарай.");
  await click("Дараагийн алхам");
  await p.locator(".promptText").waitFor();
  const first = lessons.find((l) => l.id === "0-0");
  await p.locator(".localEditor textarea").fill("МонголООР " + sentinel);
  await click("Түлхүүр үгээ шалгах");
  await has("Тохирсон түлхүүр үг · 1 / 3");
  await p.locator(".copyPrompt").click();
  await p
    .locator(".studio [role=status]")
    .filter({ hasText: /Хууллаа|Сонгосон/ })
    .waitFor();
  await click("Дараагийн алхам");
  await p
    .locator(".localPair button")
    .filter({ hasText: first.guide.scenario.wrong })
    .click();
  await has("Дахин бодоод үзээрэй");
  await p
    .locator(".localPair button")
    .filter({ hasText: first.guide.scenario.right })
    .click();
  await has("Зөв сонголт");
  await p.locator(".practiceNote textarea").fill("Хариунд нэг асуулт байна.");
  await click("Дараагийн алхам");
  await has("Хүсэлтээ сайжруулах");
  await p.locator(".localEditor textarea").fill(first.guide.prompt);
  await click("Түлхүүр үгээ шалгах");
  await has("Тохирсон түлхүүр үг · 1 → 3 / 3");
  await click("Дараагийн алхам");
  await p.locator(".practiceNote textarea").fill("Анхны бүтээлийн тэмдэглэл");
  for (const box of await p.locator(".studio .criterion input").all())
    await box.check();
  await p.reload();
  await has("Бие даан бүтээх");
  assert.equal(
    await p.locator(".practiceNote textarea").inputValue(),
    "Анхны бүтээлийн тэмдэглэл",
  );
  assert.equal(await p.locator(".studio .criterion input:checked").count(), 3);
  const file = p.waitForEvent("download");
  await click("Дадлагаа татах");
  assert.equal((await file).suggestedFilename(), "Rainy-practice-0-0.txt");
  await visit("home");
  await has("Энэ хөтөч дээр өөрөө шалгасан бүтээл · 1 / 7");
  const report = p.waitForEvent("download");
  await click("Түвшний тайлан татах");
  assert.equal((await report).suggestedFilename(), "Rainy-level-1.txt");
  await click("Түвшин сонгох");
  await p.locator(".levelChoice").first().click();
  await has("Суурь түвшин");
  await has("Анхны зурвасаа илгээх");
  await p.reload();
  await click("Суурь түвшин");
  await p.locator(".levelChoice").nth(1).click();
  await has("Хиймэл оюунаар мэдээлэл ялгуулах");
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
  await click("Дараагийн хичээл");
  await rendered("lesson/1-4/path");
  await has("Нэг санаанаас хоёр эх гаргах");
  assert.ok(p.url().endsWith("#lesson/1-4/path"));
  await p.reload();
  await visit("home");
  await has("1/1000");
  await p.locator(".missionsLink").click();
  await rendered("missions");
  assert.equal(await p.locator(".missionCard").count(), 40);
  await click("Үнэгүй");
  assert.equal(await p.locator(".missionCard").count(), 2);
  await p.getByLabel("Төсөл хайх").fill("Хавсаргах файлаа");
  assert.equal(await p.locator(".missionCard").count(), 1);
  await p.locator(".missionCard").click();
  await rendered("missions/0-22");
  const task = lessons.find((l) => l.id === "0-22");
  await p.locator(".example summary").click();
  await has(task.guide.model);
  await p.locator('a.primary[href="#lesson/0-22"]').click();
  await rendered("lesson/0-22");
  await p.locator(".stepRail button").nth(4).click();
  await p
    .locator(".localPair button")
    .filter({ hasText: task.guide.scenario.right })
    .click();
  await has("Зөв сонголт");
  await p.locator(".stepRail button").last().click();
  await p.locator(".practiceNote textarea").fill(sentinel + "-mission");
  await click("Дасгал хийх");
  for (const step of task.steps)
    await p.locator(".choice").filter({ hasText: step }).click();
  await click("Өөрийгөө шалгах");
  await has(task.context);
  await p.locator(".choice").filter({ hasText: task.wrong }).click();
  await p.locator(".choice").filter({ hasText: task.correct }).click();
  await click("Дараагийн хичээл");
  await rendered("lesson/0-23");
  await visit("progress");
  await p.locator(".corrections").filter({ hasText: task.title }).waitFor();
  await visit("missions/0-22");
  await has("1 / 5 хариулт");
  await p.locator(".workbook summary").first().click();
  assert.equal(await p.locator(".workbook .example").count(), 1);
  await has(task.solution);
  await p.locator(".workbook textarea").fill(sentinel + "-result");
  await p.reload();
  await p.locator(".workbook textarea").waitFor();
  assert.equal(
    await p.locator(".workbook textarea").inputValue(),
    sentinel + "-result",
  );
  const missionDownload = p.waitForEvent("download");
  await click("Төслийн тайлан татах");
  const savedBook = await missionDownload;
  assert.equal(savedBook.suggestedFilename(), "Rainy-mission-0-22.txt");
  const stream = await savedBook.createReadStream();
  let exported = "";
  for await (const chunk of stream) exported += chunk.toString();
  assert.ok(
    exported.includes(sentinel + "-result") &&
      exported.includes(sentinel + "-mission"),
  );
  await visit("missions/21-33");
  assert.equal(await p.locator(".workbook").count(), 0);
  await visit("home");
  assert.equal(await p.locator(".electives button").count(), 5);
  assert.equal(await p.locator(".electiveList a").count(), 6);
  await click("AI видео төлөвлөлт");
  await p.locator('.electiveList a[href="#lesson/5-84"]').click();
  await rendered("lesson/5-84");
  await has("Багц үзэх");
  await visit("home");
  await p.locator('.electiveList a[href="#lesson/1-28"]').click();
  await rendered("lesson/1-28");
  const daily = lessons.find((l) => l.id === "1-28");
  await click("Хэрэгслийн заавар");
  assert.equal(
    await p
      .locator('.studio a[href^="https://github.com/"]')
      .getAttribute("href"),
    daily.source,
  );
  await click("Rainy дотор");
  await p.locator(".stepRail button").nth(4).click();
  await p
    .locator(".localPair button")
    .filter({ hasText: daily.guide.scenario.wrong })
    .click();
  await has(daily.guide.scenario.why);
  await p
    .locator(".localPair button")
    .filter({ hasText: daily.guide.scenario.right })
    .click();
  await has("Зөв сонголт");
  await click("Дасгал хийх");
  for (const step of daily.steps)
    await p.locator(".choice").filter({ hasText: step }).click();
  await click("Өөрийгөө шалгах");
  await p.locator(".choice").filter({ hasText: daily.correct }).click();
  await click("Дараагийн хичээл");
  await rendered("lesson/2-42");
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
  await has("AI агентын эрхийг хязгаарлах");
  await p.reload();
  await has("Мэргэжлийн түвшин");
  await visit("lesson/3-0");
  await click("Багц үзэх");
  await has("Сургалтын эрх");
  db.exec("UPDATE users SET admin=1");
  await p.reload();
  await visit("lesson/4-64");
  const sim = p.locator(".simulator");
  await sim.locator("input").first().fill("190");
  await sim.locator("input").last().fill("15");
  await has("Толбо бүтэн багтлаа. Хайрцаг хамгаалагдсан.");
  await visit("lesson/5-84");
  await sim.locator("select").selectOption("24");
  await sim.locator("input").fill("120");
  await has("120 ÷ 24 = 5 секунд. Яг 5 секунд боллоо.");
  await visit("lesson/5-4/path");
  await p.locator(".stepRail button").nth(3).click();
  await has(lessons.find((l) => l.id === "5-4").guide.prompt);
  await click("English");
  await has(lessons.find((l) => l.id === "5-4").guide.english);
  await click("Монгол");
  await p.locator(".stepRail button").nth(4).click();
  await p.locator(".practiceNote textarea").fill("Зорилго биелсэн");
  await visit("lesson/0-0/path");
  await p.locator(".stepRail button").last().click();
  assert.equal(await p.locator(".practiceNote textarea").inputValue(), "");
  await visit("home");
  await p.locator(".routeSteps button").last().click();
  await p.locator('.routeList a[href="#lesson/21-20/path"]').click();
  await rendered("lesson/21-20/path");
  await has("Бүтээлээ өөр хүнд хүлээлгэн өгөх");
  await visit("admin");
  await p.waitForSelector("textarea");
  await visit("lesson/3-0");
  await click("Лабораторид турших");
  await p.locator("select").first().selectOption("2");
  await p.waitForSelector("[lang=en]");
  await visit("course/21");
  await p.locator('.projectLink[href^="#project/"]').click();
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
  await p.locator('.projectLink[href^="#project/"]').click();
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
  await visit("lesson/0-0/path");
  await p.locator(".stepRail button").nth(3).click();
  assert.ok(
    (await p.locator(".localEditor textarea").inputValue()).includes(sentinel),
  );
  await click("Түлхүүр үгээ шалгах");
  await has("Тохирсон түлхүүр үг · 1 / 3");
  await visit("lesson/1-1");
  await p.locator(".stepRail button").nth(4).click();
  await has("Орхисон үгийг олох дасгал");
  await p.locator(".localPair button").first().click();
  await p.locator(".localPair [role=status]").waitFor();
  await visit("lesson/1-27");
  await has(lessons.find((l) => l.id === "1-27").body);
  await visit("lesson/5-84");
  await has("Багц үзэх");
  await visit("missions/0-22");
  await has("1 / 5 хариулт");
  await visit("missions/21-33");
  await has("Энэ төслийн хичээлүүд Pro эрхээр нээгдэнэ.");
  assert.equal(await p.locator(".workbook").count(), 0);
  await p.context().setOffline(false);
  await p.reload();
  for (const width of [320, 390, 768, 1280]) {
    await p.setViewportSize({ width, height: 835 });
    for (const route of [
      "home",
      "courses",
      "course/1",
      "missions",
      "missions/4-66",
      "lesson/0-22",
      "lesson/21-37",
      "lesson/1-0",
      "lesson/4-32",
      "lesson/4-64",
      "lesson/5-84",
      "lesson/21-22",
      "lesson/5-81",
      "lesson/5-4/path",
      "lesson/21-20/path",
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
  assert.deepEqual(network, []);
  assert.deepEqual(issues, []);
  console.log(
    "PASS: guest, quiz retry, signup, progress sync, permissions, labs, offline, projects, notes, 96 responsive checks, no third-party requests",
  );
} catch (e) {
  console.log("Browser scenario failed at", p.url());
  throw e;
} finally {
  await b.close();
  server.close();
  db.close();
}
