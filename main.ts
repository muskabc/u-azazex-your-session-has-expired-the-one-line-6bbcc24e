import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 199;
const OUTPUT_PATH = "/output/entry.txt";

// The scorer counts characters, so a "character" here is one Unicode code
// point: [...text].length counts code points, not UTF-16 units, so an astral
// character (emoji, rare CJK) counts once, not twice.
function countChars(text: string): number {
  return [...text].length;
}

function fail(message: string): never {
  throw new Error(`main.ts: ${message}`);
}

// Read line.txt and return its single line, failing with a specific reason
// when the file is empty, blank, or holds more than one line.
function readLine(sourcePath: string): string {
  const raw = readFileSync(sourcePath, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/);
  // A single trailing newline produces one empty final segment; drop it.
  if (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
  if (lines.length !== 1) {
    fail(`line.txt must contain exactly one line, found ${lines.length}`);
  }
  const line = lines[0].trim();
  if (line.length === 0) {
    fail("line.txt must not be empty or whitespace only");
  }
  return line;
}

// The entry contract: one line, 1-199 characters, no control characters
// (a stray tab or carriage return would break the "one line" rule).
// Returns the codepoint count so the caller can report it.
function validateLine(line: string): number {
  if (/[\u0000-\u001F\u007F]/.test(line)) {
    fail("line must not contain control characters");
  }
  const n = countChars(line);
  if (n > MAX_CHARS) {
    fail(`line is ${n} characters, over the ${MAX_CHARS} limit`);
  }
  return n;
}

// Write the line with no trailing newline, then read the file back and
// prove the entry on disk is byte-identical to the validated line —
// checked both as text and as bytes, so an encoding surprise cannot slip
// through a decode that happens to look right.
function writeEntry(line: string): void {
  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, line, "utf8");
  const written = readFileSync(OUTPUT_PATH);
  if (written.length !== Buffer.byteLength(line, "utf8")) {
    fail("verification failed: /output/entry.txt has the wrong byte length");
  }
  if (written.toString("utf8") !== line) {
    fail("verification failed: /output/entry.txt does not match line.txt");
  }
  if (written[written.length - 1] === 0x0a) {
    fail("verification failed: /output/entry.txt ends with a newline");
  }
}

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const line = readLine(join(here, "line.txt"));
  const n = validateLine(line);
  writeEntry(line);
  console.error(`wrote ${n} characters to ${OUTPUT_PATH}`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
