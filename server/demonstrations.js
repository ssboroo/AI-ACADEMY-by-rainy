import { readFileSync } from "node:fs";

// Each row is keyed by the permanent first lesson ID of a five-part case.
function readCases(file, size, count) {
  const rows = new Map();
  for (const row of readFileSync(new URL(file, import.meta.url), "utf8")
    .trim()
    .split(/\r?\n/)) {
    const [id, ...text] = row.split("|").map((s) => s.trim());
    if (
      !/^\d+-\d+$/.test(id) ||
      rows.has(id) ||
      text.length !== size ||
      text.some((s) => !s)
    )
      throw Error("Invalid worked example: " + id);
    rows.set(id, text);
  }
  if (rows.size !== count) throw Error("Missing examples: " + file);
  return (id) => {
    if (!rows.has(id)) throw Error("Missing example for " + id);
    return rows.get(id);
  };
}
export const illustration = readCases("./examples.txt", 6, 80);
export const comparison = readCases("./comparisons.txt", 3, 44);

export const methodHint = readCases("./method-hints.txt", 1, 44);
