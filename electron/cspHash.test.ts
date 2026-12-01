// The renderer CSP allows index.html's inline theme script by sha256. The browser hashes the
// script text after the HTML parser normalises line endings to LF, so the hash must too: a CRLF
// checkout hashed verbatim yields a hash the browser rejects and the theme bootstrap never runs
// (dark first frame on light-theme installs, with nothing in the console of a packaged build).
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { inlineScriptCspHash } from "./cspHash";

const root = fileURLToPath(new URL("..", import.meta.url));
const html = readFileSync(join(root, "index.html"), "utf8");
const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("base64");

let passed = 0;
function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed++;
  console.log(`PASS: ${message}`);
}

const sample = "<html><body>\n<script>\n  var a = 1;\r\n  var b = 2;\n</script>\n</body></html>";
const lfOnly = sample.replace(/\r\n?/g, "\n");
const expected = sha256("\n  var a = 1;\n  var b = 2;\n");

assert(inlineScriptCspHash(sample) === expected, "CRLF script hashes as its LF-normalised text");
assert(inlineScriptCspHash(lfOnly) === expected, "LF script hashes to the same value");
assert(inlineScriptCspHash(sample) !== sha256("\n  var a = 1;\r\n  var b = 2;\n"), "raw CRLF bytes would have produced a different (rejected) hash");
assert(inlineScriptCspHash('<script type="module" src="./a.js"></script>\n<script>var a = 1;</script>') === sha256("var a = 1;"), "Vite's module script tag is ignored, the plain script is hashed");
assertThrows(() => inlineScriptCspHash("<script>var a = 1;</script><script>var b = 2;</script>"), "two plain inline scripts are refused instead of hashing the wrong one");
assertThrows(() => inlineScriptCspHash("<html></html>"), "a page without the plain inline script is refused");

const source = inlineScriptCspHash(html);
const crlfCopy = html.replace(/\r?\n/g, "\r\n");
assert(inlineScriptCspHash(crlfCopy) === source, "index.html hashes identically with LF or CRLF line endings");
assert(source === sha256(html.match(/<script>([\s\S]*?)<\/script>/)![1].replace(/\r\n?/g, "\n")), "index.html hash equals sha256 of its normalised inline script");

function assertThrows(fn: () => string, message: string): void {
  let threw = false;
  try {
    fn();
  } catch {
    threw = true;
  }
  assert(threw, message);
}

console.log(`\nResult: ${passed} passed, 0 failed`);
