let cookie = "";
async function call(path, body, status = 200) {
  const r = await fetch("http://localhost:8788" + path, {
    method: body ? "POST" : "GET",
    headers: {
      cookie,
      origin: "http://localhost:8788",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  console.log(path, r.status);
  if (r.status !== status) throw Error((await r.text()).slice(0, 160));
  cookie = r.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  return r.json().catch(() => null);
}
async function test() {
  await call("/healthz");
  const account = {
    name: "tester" + Date.now(),
    password: crypto.randomUUID(),
  };
  const { recovery } = await call("/api/register", account);
  const { lessons } = await call("/api/state");
  if (lessons.length !== 800 || lessons.some((l) => !l.free && l.body))
    throw Error("catalog");
  let l = lessons.find((l) => l.free);
  await call("/api/attempt", { id: l.id }, 422);
  await call("/api/attempt", { id: l.id, answer: l.correct, steps: l.steps });
  await call("/api/level", { level: 1 });
  await call("/api/graduation");
  await call("/api/graduation/submit", {}, 403);
  await call("/api/orders", { plan: 0 }, 503);
  await call("/api/admin/lesson", {}, 403);
  await call("/api/logout", {});
  await call("/api/attempt", {}, 401);
  await call("/api/login", account);
  if ((await call("/api/state")).progress.length !== 1) throw Error("lost");
  await call("/api/recover", { ...account, recovery });
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
