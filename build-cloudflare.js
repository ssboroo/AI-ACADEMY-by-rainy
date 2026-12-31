import { readFileSync as read, writeFileSync as write } from "node:fs";
import { lessons, courses, plans } from "./server/content.js";
import { curriculum } from "./server/tools.js";
import { validLesson } from "./server/catalog.js";
if (lessons.length !== 668 || new Set(lessons.map(l=>l.id)).size !== lessons.length || !lessons.every(validLesson))
  throw Error("Invalid catalog");
const seed = lessons.map((l) => ({ ...l }));
const catalog = { seed, courses, plans, levels: curriculum.length };
write(
  "dist/_worker.js",
  "const {seed,courses,plans,levels}=" +
    JSON.stringify(catalog) +
    ";\n" +
    read("cloudflare/worker.js", "utf8"),
);
write(
  "dist/_routes.json",
  JSON.stringify({ version: 1, include: ["/api/*", "/healthz"], exclude: [] }),
);
