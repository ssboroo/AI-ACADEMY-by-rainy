import { test } from "node:test";
import assert from "node:assert/strict";
import { inspect } from "../server/check-services.js";
test("preflight matches the exact certificate and never issues credentials", async () => {
  const env = {
    CERTIFIER_TOKEN: "dummy-private-token",
    CERTIFIER_GROUP_ID: "template",
    PUBLIC_ORIGIN: "https://academy.example.org",
    GOOGLE_CLIENT_ID: "test",
    GOOGLE_CLIENT_SECRET: "example",
  };
  const seen = [];
  const result = await inspect(env, async (url, init) => {
    seen.push([url, init.method || "GET"]);
    return Response.json({ id: "template", name: "Applied AI & Automation" });
  });
  assert.deepEqual(seen, [
    ["https://api.certifier.io/v1/groups/template", "GET"],
  ]);
  assert.equal(result["Certifier template lookup"], "ok");
  assert.equal(result["Google OAuth URL only"], "ok");
  assert.ok(!JSON.stringify(result).includes(env.CERTIFIER_TOKEN));
  const mismatch = await inspect(env, async () =>
    Response.json({ id: "template", name: "Other" }),
  );
  assert.notEqual(mismatch["Certifier template lookup"], "ok");
});
