// Only the server bundle contains full lessons. All static assets live in dist/.
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { lessons, plans, courses } from "../server/content.js";
import { validLesson } from "../server/catalog.js";
if (lessons.length !== 1000 || !lessons.every(validLesson))
  throw Error("Invalid catalog");
const dest = new URL("../.edge-build/", import.meta.url);
mkdirSync(dest, { recursive: true });
for (const file of [
  "api",
  "catalog",
  "rainy",
  "payment",
  "identity",
  "graduation",
  "welcome",
])
  copyFileSync(
    new URL("../server/" + file + ".js", import.meta.url),
    new URL(file + ".js", dest),
  );
copyFileSync(
  new URL("../server/content.js", import.meta.url),
  new URL("content.js", dest),
);
// This example has no account data or personal links.
import { welcomeEmail } from "../server/welcome.js";
writeFileSync(
  new URL("../dist/welcome-preview.html", import.meta.url),
  welcomeEmail(
    "https://rainy-ai-academy.ai-social-shop-cloudflare.workers.dev",
    "Суралцагч",
  ).html,
);
