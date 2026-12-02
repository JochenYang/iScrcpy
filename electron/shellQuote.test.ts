// `adb shell` re-splits its arguments on the device, so a device path must travel as
// one quoted word. This pins the quoting and the two shell call sites in main.ts that
// take a user path (delete, create folder); push and pull send the path as a local
// argument and need no quoting. The old `sanitizeDevicePath` stripped characters out of
// the path instead, which silently pointed at another file (1.5.0: a name with a space
// was split in two, `rm -f` on the halves exited 0 and the UI reported "deleted").
import { readFileSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { quoteForDeviceShell } from "./shellQuote";

const root = fileURLToPath(new URL("..", import.meta.url));
const main = readFileSync(join(root, "electron/main.ts"), "utf8");

let passed = 0;
function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed++;
  console.log(`PASS: ${message}`);
}

assert(quoteForDeviceShell("/sdcard/ui.xml") === "'/sdcard/ui.xml'", "a plain path is wrapped in single quotes");
assert(
  quoteForDeviceShell("/sdcard/嗚先生_智能深色-26 9键.bds") === "'/sdcard/嗚先生_智能深色-26 9键.bds'",
  "a name with a space and non-ASCII characters stays one quoted word",
);
assert(quoteForDeviceShell("it's") === "'it'\\''s'", "an embedded single quote is closed, escaped and reopened");
assert(
  quoteForDeviceShell("$(rm -rf /);x`y`") === "'$(rm -rf /);x`y`'",
  "shell metacharacters stay literal inside the quotes",
);
assert(
  quoteForDeviceShell("  padded  ") === "'  padded  '",
  "leading and trailing spaces are kept (they are part of the name)",
);

assert(!main.includes("sanitizeDevicePath"), "main.ts no longer rewrites device paths by stripping characters");
assert(
  main.includes('["-s", deviceId, "shell", `rm -rf -- ${quoteForDeviceShell(devicePath)}`]'),
  "delete sends one quoted rm command to the device shell",
);
assert(
  main.includes('["-s", deviceId, "shell", `mkdir -p -- ${quoteForDeviceShell(devicePath)}`]'),
  "create folder sends one quoted mkdir command to the device shell",
);
assert(
  main.includes('["-s", deviceId, "pull", devicePath, validatedPath]') &&
    main.includes('["-s", deviceId, "push", filePath, devicePath]'),
  "pull and push pass the device path through unchanged",
);

console.log(`\nResult: ${passed} passed, 0 failed`);
