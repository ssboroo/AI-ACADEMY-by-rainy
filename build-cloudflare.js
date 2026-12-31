import { readFileSync, writeFileSync } from "node:fs";
import { lessons as seed, courses, plans } from "./server/content.js";
const legacy = JSON.parse(readFileSync("server/legacy-titles.json", "utf8"));
const catalog = { seed, courses, plans, legacy, levels: courses.length };
writeFileSync(
  "dist/_worker.js",
  "const {seed,courses,plans,legacy,levels}=" +
    JSON.stringify(catalog) +
    ";\n" +
    readFileSync("cloudflare/worker.js", "utf8"),
);
writeFileSync(
  "dist/_routes.json",
  JSON.stringify({ version: 1, include: ["/api/*", "/healthz"], exclude: [] }),
);
