import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const raw = readFileSync(join(here, "line.txt"), "utf8");

// Strip a UTF-8 BOM if present, then take the single line.
const text = raw.replace(/^\uFEFF/, "").trim();
const lines = text.split(/\r?\n/);

if (lines.length !== 1 || lines[0].length === 0) {
  throw new Error("line.txt must contain exactly one non-empty line");
}
const line = lines[0];
if (line.length > 199) {
  throw new Error(`line is ${line.length} characters, over the 199 limit`);
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", line, "utf8");
