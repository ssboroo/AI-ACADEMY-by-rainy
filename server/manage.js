import { DatabaseSync, backup } from "node:sqlite";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const file = process.env.DB_PATH || "data/academy.db";
if (!existsSync(file)) throw Error("Start the academy server first");
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
const [action, arg] = process.argv.slice(2);
if (action === "backup") {
  const out = resolve(file + "-" + Date.now() + ".backup");
  await backup(db, out);
  const check = new DatabaseSync(out, { readOnly: true });
  if (check.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
    throw Error("Integrity check failed");
  check.close();
  console.log(out);
} else if (["admin", "student"].includes(action) && arg) {
  const result = db
    .prepare("UPDATE users SET admin=? WHERE name=?")
    .run(action === "admin" ? 1 : 0, arg.trim().normalize().toLowerCase());
  if (!result.changes) throw Error("User not found");
  console.log("Updated role for", arg);
} else throw Error("Expected backup | admin NAME | student NAME");
db.close();
