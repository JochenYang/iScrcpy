// The window colour lives in three places on purpose (index.html must paint before the
// stylesheet loads, main.ts paints before the renderer exists); this pins them together.
import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

let passed = 0;
function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed++;
  console.log(`PASS: ${message}`);
}

const main = read("electron/main.ts");
const html = read("index.html");
const css = read("src/styles/index.css");

const fromMain = main.match(/theme === "light" \? "(#[0-9a-f]{6})" : "(#[0-9a-f]{6})"/);
const fromHtmlDark = html.match(/html\.dark \{ background: (#[0-9a-f]{6}); \}/);
const fromHtmlLight = html.match(/html\.light \{ background: (#[0-9a-f]{6}); \}/);
const fromHtmlTransparent = /^ {6}html \{ background: transparent; \}$/m.test(html);
const fromHtmlBodyFallback = /^ {6}html:not\(\.light\):not\(\.dark\) body \{ background: transparent; \}$/m.test(html);
const fromHtmlNoDefaultClass = /<html(?![^>]*\bclass\s*=)[^>]*>/.test(html);
const fromThemeLightToggle = /classList\.toggle\("light", theme === "light"\)/.test(read("src/lib/theme.tsx"));
const fromCssLight = css.match(/^ {2}--background: (#[0-9a-f]{6});/m);
const fromCssDark = css.match(/^ {2}--background: (#[0-9a-f]{6}); \/\* Catppuccin/m);

const sources = fromMain && fromHtmlDark && fromHtmlLight && fromHtmlTransparent && fromHtmlBodyFallback && fromHtmlNoDefaultClass && fromThemeLightToggle && fromCssLight && fromCssDark;
assert(sources, "all three sources expose a light and a dark colour, an unclassed page stays transparent (html and body), and theme.tsx sets the light class");
if (fromMain && fromHtmlDark && fromHtmlLight && fromCssLight && fromCssDark) {
  const [, mainLight, mainDark] = fromMain;
  assert(mainLight.toLowerCase() === fromHtmlLight[1].toLowerCase(), "main.ts light window colour matches index.html");
  assert(mainDark.toLowerCase() === fromHtmlDark[1].toLowerCase(), "main.ts dark window colour matches index.html");
  assert(fromCssLight && fromCssLight[1].toLowerCase() === mainLight.toLowerCase(), "index.css --background (light) matches main.ts");
  assert(fromCssDark && fromCssDark[1].toLowerCase() === mainDark.toLowerCase(), "index.css --background (dark) matches main.ts");
}

console.log(`\nResult: ${passed} passed, 0 failed`);
