import {rmSync} from "node:fs";
for(const dir of ["dist/ms","dist/mn"])rmSync(dir,{recursive:true,force:true});
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true }).filter(
  (f) => /\.[a-z0-9]+$/i.test(f) && f !== "sw.js",
);
const h = createHash("sha256").update(readFileSync("sw.js"));
for (const file of files) h.update(file).update(readFileSync("dist/" + file));
writeFileSync(
  "dist/sw.js",
  "const VERSION='rainy-" +
    h.digest("hex").slice(0, 16) +
    "';\n" +
    readFileSync("sw.js", "utf8").replace(
      "ASSETS",
      JSON.stringify(["/", ...files.map((f) => "/" + f.replaceAll("\\", "/"))]),
    ),
);
