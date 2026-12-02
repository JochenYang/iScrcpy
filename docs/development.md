# Development

Environment, commands, verification gates and the rules that are easy to get wrong.
One source of truth for "how do I build, test and extend this"; architecture lives in
`docs/architecture.md`, UI conventions in `docs/design-system.md`.

## Environment

- Node.js 20 LTS or newer, npm 10+.
- npm 12 blocks install scripts unless `package.json` → `allowScripts` approves them; `electron` is approved there so its postinstall can fetch the binary. If `npm run dev` fails with `Electron uninstall`, `node_modules/electron/path.txt` is missing: run `node node_modules/electron/install.js`. On Node 26 that script can exit 0 without extracting anything (`extract-zip` 2.0.1 never resolves); then extract the cached zip by hand: `/c/Windows/System32/tar.exe -xf "%LOCALAPPDATA%\electron\Cache\electron-v<version>-win32-x64.zip" -C node_modules\electron\dist` and write `electron.exe` into `node_modules/electron/path.txt`. Check with `npx electron --version`.
- Bundled `scrcpy` / `adb` live in `app/win`, `app/mac`, `app/linux` — nothing to install for them.
- A device is **not** required for the default gate (unit tests + static checks + `scrcpy --help`). Hardware E2E is a separate, explicitly requested step.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | `electron-vite dev` — renderer on `http://127.0.0.1:5173` (IPv4 loopback on purpose: `localhost` resolves to `::1` first, and when IPv6 loopback is blocked — VPN, firewall, sandbox — a Vite bound to `::1` leaves Electron with `ERR_CONNECTION_REFUSED` and a blank window), DevTools open |
| `npm run build` | `electron-vite build` → `out/` |
| `npm run lint` | ESLint flat config; **errors block**, warnings are pre-existing |
| `npm run test:args` | `electron/scrcpyArgs.test.ts` + `electron/sessionOverrides.test.ts` (import the real modules) + `electron/windowColour.test.ts` (window colour consistent across `main.ts`, `index.html`, `index.css`) + `electron/cspHash.test.ts` (CSP hash of the inline script is line-ending independent) + `electron/shellQuote.test.ts` (device paths reach the `adb shell` as one quoted word; `main.ts` never rewrites a path) |
| `npx tsc --noEmit -p tsconfig.json` | renderer + preload types |
| `npx tsc --noEmit -p tsconfig.electron.json` | main process types |
| `npm run dist:win` / `dist:mac` / `dist:linux` / `dist:all` | `electron-builder` packages (`forge.config.cjs` is legacy; leave it) |
| `npm run generate-icons` | `scripts/convert-icon.mjs` |
| `node scripts/check-i18n-keys.mjs <key...>` | verifies every listed i18n key exists in all 7 locales |

Restart `npm run dev` after changing `src/styles/index.css` or adding a component
directory: Vite HMR pushes new TSX but not a re-scanned Tailwind sheet, so a stale
dev server shows unstyled components even though `npm run build` is correct.

## Verification gate (before handoff)

Run in this order; the first failure stops the chain:

1. `npx tsc --noEmit -p tsconfig.json && npx tsc --noEmit -p tsconfig.electron.json`
2. `npm run lint` (0 errors)
3. `npm run test:args`
4. `npm run build`
5. Scrcpy flag changes only: `app/win/scrcpy.exe --help` must list every flag you emit; for risky flags run `scrcpy --that-flag` and confirm it is not `unknown option`.
6. UI changes: the user looks at the running app. Production-only behaviour (menu removal, `devTools: false`, DevTools chords) is verified with a packaged build — `app.isPackaged` is `false` under `electron .`.

Packaging note: `electron-builder` extracts its `winCodeSign` cache with 7-Zip and needs **Windows symlink privilege** (the archive contains macOS dylib symlinks). Enable Developer Mode or run `npm run dist:win` once from an elevated terminal; later builds work unelevated once the cache exists.

Hard rules for scrcpy argv, session state, device status and process lifecycle are in
the repository root `AGENTS.md`; they are not repeated here.

## Tailwind 4 and `index.css`

- The stylesheet **must** start with `@import "tailwindcss";` (+ `@import "tw-animate-css";`). The legacy `@tailwind base/components/utilities` directives only generate classes for files that existed when the server started — new components render unstyled. `@source` does not fix that setup.
- `src/styles/index.css` holds **only** tokens (`:root` light, `.dark` dark), `@theme inline` mapping to the shadcn semantic names beUI uses, a few globals (body font, scrollbar), beUI `@utility` blocks and the `prefers-reduced-motion` rule. Component styling lives in Tailwind classes.
- Never add hand-written BEM classes, hex/rgb literals or inline `style` in `src/pages` / `src/components` (inline style is allowed only for CSS-variable objects such as `--sidebar-width`). `tmp/css-inventory.mjs` (gitignored) lists which TSX files still reference classes defined in `index.css`.
- Adding a beUI component rewrites parts of `index.css` (it appends theme variables and once glued a light-theme variable list onto another line). Diff `index.css` after every install and restore the project palette: dark `--background #181825`, `--card #1e1e2e`, `--success #4ade80`, `--warning #fbbf24`.

## Theme and first paint

- `index.html` carries a tiny inline script that sets an explicit `light` or `dark` class on `<html>` from `localStorage.theme` (default dark) before React mounts; `src/lib/theme.tsx` keeps both classes in sync afterwards. Keep both reading the same key. The markup carries **no default class**: before the script runs, `<html>` has no background of its own (`html { background: transparent }`), so any frame painted that early shows the theme-aware window colour instead of a hardcoded mode. `html.light` / `html.dark` carry the page background (`index.css` repeats the same two rules for the bundle) — never reintroduce a bare `html { background: … }` or a `class="dark"` on the tag.
- `:root` is the light palette, `.dark` the dark one. The app is dark by default; `ThemeToggle` (beUI, `variant="circle" start="top-right"`) sits in the title bar.
- Electron's `BrowserWindow.backgroundColor` follows the saved theme: `theme.tsx` mirrors every choice into `settings.json` (`ui.theme` via the `set-theme` IPC, also on first mount), and `createWindow` paints the window with `#ffffff` / `#181825` (mirror of `--background`) — the window colour is what shows between `show()` and the renderer's first frame, and a hard-coded dark value flashed dark on every launch for light-theme users. `index.html` paints `<html>` in the same colour as soon as the theme class is set (keep all of these hex values in sync) and carries the **startup splash** (`#splash`: the shimmer wordmark enters first, the logo fades in 450 ms later and breathes — the beUI text-shimmer recipe as plain CSS so it runs before the bundle; a slogan line follows the wordmark 0.6 s later in the OS language — `app.slogan` from the 7 locale files (single source), injected into the inline script's `__ISCRCPY_SPLASH_SLOGANS__` placeholder by `splashSlogans()` in dev and build, chosen by `navigator.language` with the i18n fallback zh-CN, written on `DOMContentLoaded` because the element is parsed after the script; `#root` stays `visibility: hidden` + `pointer-events: none` behind it, otherwise hovering "through" the splash opened tooltips). The window shows on `ready-to-show` with that splash; `App`'s first effect adds `html.app-ready` no earlier than `MIN_SPLASH_MS` (3 s, the user's choice — 1.4 s read as "gone before the motion is seen") after page load so the entrance is readable even when the app mounts instantly, which fades the app in (`#root` starts at opacity 0) and the splash out, then removes the splash. No IPC is involved in the reveal. If the bundle or the first render throws, the inline script's `error` / `unhandledrejection` listeners add `app-ready` too, so a broken startup uncovers the page instead of breathing forever like a healthy load. Measured on a packaged build: wordmark in by 0.5 s, logo in by 1.0 s, crossfade at 3.0–3.4 s, splash gone by 3.6 s; window colour logged as `theme: light, background #FFFFFF` on the second launch; 0 tooltips while hovering a nav button during the splash, 1 after.
- **The theme script must stay before the `<style>` in `index.html`.** Blink yields after parsing a `<style>` and can paint that frame before running the next inline script, so the class has to be in place before anything can paint. Evidence came from a CDP screencast (`Page.startScreencast` attached via `--remote-debugging-port` before the window showed): with the stylesheet first, compositor frames 1–11 were `#181825`, frame 12 white. `webContents.capturePage()` is useless for this: it forces a fresh frame and showed white throughout. The main process logs one `Startup frame …` line per launch (corner/centre pixel, renderer class and stored theme) for the renderer side.
- **The CSP hash must be taken over LF-normalised script text** (`electron/cspHash.ts`, pinned by `electron/cspHash.test.ts`). The HTML parser turns CRLF into LF while reading the input stream, and CSP hashes the script *after* that; the plugin used to hash the file's raw bytes, so a CRLF `index.html` produced a hash the browser rejected and silently blocked the inline theme script — the dark first frame light-theme users kept seeing in the installed 1.4.4 (built from a CRLF checkout) while every LF build looked fine. Diagnosis on a copy of the install: the script's own `window.__probe` record never appeared until the hash was recomputed over the normalised text; with that one change frames 1–12 went from `#181825` to white without touching the markup. Check any packaged build with the asar-extracted `index.html`: declared `sha256-…` must equal sha256 of the inline script with `\r\n`/`\r` → `\n`.
- The production CSP (`electron.vite.config.ts` → `contentSecurityPolicy()`) hashes that inline script into `script-src` through `inlineScriptCspHash()`; editing the script needs no extra step, the hash is recomputed on every build, and the plugin's `closeBundle` re-reads `out/renderer/index.html` and fails the build if the declared hash differs from what the browser will compute. The main process logs every CSP refusal as `Renderer CSP violation …` (packaged builds have DevTools closed). If the theme ever flashes the wrong mode in a packaged build, a blocked inline script is the first suspect: open the app with `--remote-debugging-port`, read the console for `Refused to execute inline script`, and compare the declared hash with the normalised one. If the script *is* blocked, an unclassed page must stay transparent all the way down (`html` **and** `body` — the canvas falls back to `<body>`'s background, and the bundle gives `<body>` the light palette whenever no `.dark` class exists), so the theme-aware window colour keeps showing instead of a white splash for dark users.

## beUI components

beUI is a shadcn registry (`@beui` in `components.json`, `https://beui.dev/r/{name}.json`). Sources are copied into `src/components/motion/` and `src/lib/` — they are **vendored**, project-owned afterwards, and `npx shadcn@latest add @beui/<slug> --overwrite` will reset them.

Install / update:

```text
npx shadcn@latest add @beui/<slug> --yes --overwrite
```

`--overwrite` is required because the CLI prompts interactively on existing files and, when piped, exits 0 after installing only part of the set. **After every install, re-apply the project patches** (all live in beUI-owned files) and run the gate:

| File | Patch | Why |
|---|---|---|
| `src/components/motion/select.tsx` | `selectSound` imported from `@/lib/sounds/select`; `useOnOpen(open, () => setGlide(false))` in `SelectContent`; `group` / `id` props backed by `@/lib/select-group` (`useSyncExternalStore`) | ships with a self-import (beUI bug); without the reset the highlight pill springs up from the panel's unfolding position instead of landing on the selected option; the group keeps one panel open per page without a page-level `openSelect` state, whose re-render blocked the Display page for ~100 ms per open under the React dev build |
| `src/components/motion/animated-sidebar/menu-button.tsx` | active pill `bg-primary/15` + `text-primary`; `rounded-xl` when collapsed; `justify-center px-0` when collapsed and the label is `absolute`; no native `title` | brand tint, centred rail icon, no native tooltips |
| `src/components/motion/animated-sidebar.tsx` (`AnimatedSidebarMenu`) | pill class read from `useAnimatedSidebarPanel()` (`rounded-xl` collapsed / `rounded-full` expanded) | hardcoded `rounded-full` ignores the collapsed rail |
| `src/components/motion/switch.tsx` | `userInteracted` ref → `transition.layout` duration 0 until first click | async settings load otherwise slides the thumb ("drift") |
| `src/components/motion/loader.tsx` | `reduce = false`; Spinner is a plain `<svg className="animate-spin">` | loaders are feedback; motion loops freeze inside overlays |
| `src/components/motion/theme-toggle.tsx` | `forwardRef`; `toggle(origin)` writes `--beui-vt-origin` from click coordinates; `reduce = false`; `useTheme` from `@/lib/theme` | Tooltip wrapping, circle from the button, no next-themes |
| `src/components/motion/mute-toggle.tsx` | `forwardRef`; `h-8 w-8` default | Tooltip wrapping, match neighbouring icon buttons |
| `src/components/motion/status-icon.tsx` | `text-success / text-warning / text-destructive` | match badge colours |
| `src/components/motion/button/base.tsx` | `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50` | one keyboard focus ring for every button (the stock base relied on the UA outline)
| `src/components/motion/animated-toast-stack.tsx` | `top-center` is `top-12` | the app has a 40 px title bar; toasts must not cover its drag area
| `src/components/motion/download-button.tsx` | dropping arrow and drifting stripes use `animate-download-drop` / `animate-download-drift` (CSS keyframes defined in `index.css`); `STRIPE` / `DROP` / `DRIFT` constants and the `EASE_IN` import removed | motion loops freeze inside the update dialog |
| `src/components/motion/text-morph.tsx` | `measureGlyphs()` returns null while the root is not laid out (`offsetWidth === 0`); a `ResizeObserver` on the root re-measures when it is | keep-alive tabs hide pages with `display: none`, which reads every box as 0 — a morph (or the idle pre-mount) while hidden otherwise springs the box to width 0 and the save button collapses into a circle |
| `src/components/motion/tabs.tsx` (`Tabs`, `TabsContent`, `TabsTrigger`) | one `motion.div` for both states: `hidden={!active}` + `animate` opacity/x keyframes `[direction * 8, 0]`, `initial={false}`, no `key`; `Tabs` tracks `selection.previous` and exposes `direction` (+1 towards a tab right of the previous one) in its context; trigger gets `focus-visible:ring-2 focus-visible:ring-ring/50` | the stock component swaps a hidden `<div>` for a keyed `motion.div`, remounting the whole panel on every activation (~150 ms of jsxDEV per switch on the Display settings panes); pages using it should keep the Tabs **uncontrolled** so the page itself does not re-render on switch; keyframes pin the entry side because a hidden panel parks at x 0 |
| `src/components/motion/morphing-modal.tsx` | `sourceRef` prop: a `motion.div` shell (`w-full max-w-sm` + `className`) wraps the panel and carries `x/y/scale` (origin `0 0`); open = `useLayoutEffect` measures the trigger and animates the shell from it (`MORPH` = `SPRING_MORPH`), close = `exit` variant folds it back on the same spring; with a source the panel animates opacity only; `morphing` window (starts `morph`, ends when the entrance finishes while still open / `onExitComplete`) turns the panel's `layout` and the view wrapper's `layout="position"` off while the shell carries a transform; the live box is read back as `left = rect.left − x`, `width = rect.width / s` (no division on the edge — StrictMode's second effect pass measures with the first pass's transform already applied) | the stock modal rises in place from the layer; the shell exists because the panel's `layout` projection and a manual transform must not share one element; a re-render mid-morph (update check returning) would otherwise re-measure the panel inside the shell's scale and snap it back, while a plain `layoutDependency={viewId}` would also kill the height animation between spinner and release notes |

Conventions that are not patches but rules:

- No native `title=` for hover hints — wrap with beUI `<Tooltip content side>`. `TooltipTrigger` and `DropdownMenuTrigger` both clone a ref onto their child, so they cannot nest; anchor the tooltip on a wrapping `<span className="inline-flex">`.
- Anything that must animate continuously inside `MorphingModal` / `DropdownMenu` uses CSS keyframes; motion `repeat: Infinity` under `AnimatePresence initial={false}` mounts at its end value and never loops.
- `sound` props are always `useSoundSettings().enabled`, never a literal. Without the root `UiSoundsGate` → `SoundProvider`, any `sound` prop would play at full volume.
- Project is React 19 (`react@19.3`). beUI and `motion` target React 19; do not re-add React 18 shims (`inert` string form, readonly-ref casts, `react-inert.d.ts`).

## Diagnosing animation problems

Do not reason from registry keys or hidden windows. `MinAnimate`/`VisualFXSetting` do not map to Chromium's `prefers-reduced-motion`, and a `BrowserWindow({ show: false })` throttles `requestAnimationFrame` to ~0, which stalls motion's frame loop and fakes a "frozen" component. Reproduce in a **visible** window that loads the real compiled CSS (`out/renderer/assets/index-*.css`); a bare esbuild bundle has no Tailwind, so class-based animation reads `none`.

## Dev startup focus ring

Opening DevTools as a **separate window** makes Chromium move `document.activeElement` onto the page's first focusable element (the title-bar sidebar toggle). When the main window regains focus that element matches `:focus-visible` and draws a ring at startup; React code does not focus anything. Docked DevTools does not do this and packaged builds have no DevTools, so it is dev-only. `createWindow` blurs the element on `devtools-opened` in `electron/main.ts` — remove that and the ring comes back. To re-probe: after `openDevTools`, read `document.activeElement` and `matches(":focus-visible")` through `webContents.executeJavaScript` in a visible window.

## Dev-mode frame pacing

`npm run dev` runs the React dev build with StrictMode: every re-render of a large page costs ~100–250 ms of `jsxDEV` work that production never pays, so a page-level state change reads as a stutter only in dev. Two invariants keep dev honest: (1) opening a Select must not re-render its page — pages use `createSelectGroup()` + the `group`/`id` props instead of an `openSelect` state; (2) kept-alive pages render once — `App`'s `TabPanel` memoizes the page element, so a switch only flips `hidden` (255 ms → 30 ms to first frame in dev). A settings change still re-renders that one page (~170 ms in dev, <7 ms in production); fixing it means memoized section components. To measure the real dev renderer, start it with `npx electron-vite dev -- --remote-debugging-port=9224` and drive CDP — the window must be visible or `requestAnimationFrame` stalls (`document.visibilityState === "hidden"` when occluded; pin it topmost for the run).

## i18n

- 7 locales: `en-US`, `zh-CN`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `tr-TR`. `fallbackLng` is `zh-CN`.
- Every new key is translated in all 7 files; `node scripts/check-i18n-keys.mjs keys...` fails on a missing one.
- `README_<locale>.md` and `documents/<locale>.md` are the user-facing counterparts; keep their structure in sync when the UI changes.

## Release

1. Update `package.json` version, `CHANGELOG.md` (Keep a Changelog), and `version.json` (per-locale release notes + download URLs + a `sha256` per installer, keyed like `downloadUrl`: `certutil -hashfile dist\iScrcpy-<v>-win-x64.exe SHA256`, `shasum -a 256` on macOS/Linux). The app verifies the downloaded installer against it and deletes the file on mismatch; a manifest without the field (1.3.0 and earlier) is accepted with a warning in the log.
2. `npm run dist:<os>`; verify on the packaged build: DevTools chords disabled, bundled scrcpy/adb present under `resources/app/<os>`.
3. Release notes are shown in-app by `UpdateDialog`; `getLocalizedReleaseNotes` picks the locale and `src/components/ReleaseNotes.tsx` renders them as formatted text (headings `###`, bullet lists `- `, inline `` `code` `` and `**bold**`; a deliberate subset — no raw HTML is ever emitted, everything else stays plain text). The same markdown is the GitHub Release body, so write notes in that subset; raw `###`/`- ` markers showing in the dialog mean the renderer was bypassed.

## Logs and settings

- Runtime data lives in `app.getPath("userData")`: `settings.json`, `logs/` (7-day retention), installer cleanup.
- Log level is controlled from the Logs page (`get/set-log-level`); `logger` in `electron/logger.ts`.
