import { createHash } from "crypto";

/**
 * CSP sha256 (base64) of index.html's one inline <script>, hashed the way the browser hashes
 * it when matching `script-src 'sha256-…'`.
 *
 * The HTML parser normalises CRLF and lone CR to LF while reading the input stream, *before*
 * the script text is hashed for CSP. Hashing the file's raw bytes therefore produces a hash the
 * browser rejects as soon as index.html has Windows line endings — and the theme bootstrap is
 * silently blocked (the dark first frame on light-theme installs built from a CRLF checkout,
 * while LF checkouts built fine).
 */
export function inlineScriptCspHash(html: string): string {
  // Only the attribute-less <script> counts: Vite injects its own with type="module".
  const scripts = html.match(/<script>[\s\S]*?<\/script>/g) ?? [];
  if (scripts.length !== 1) {
    throw new Error(`index.html: expected exactly one plain inline <script> (the pre-paint theme script), found ${scripts.length}`);
  }
  const source = scripts[0].slice("<script>".length, -"</script>".length);
  return createHash("sha256").update(source.replace(/\r\n?/g, "\n"), "utf8").digest("base64");
}
