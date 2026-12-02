# AGENTS.md — iScrcpy contributor notes

Rules for humans and AI agents working in this repository. **Project rules override personal global agent configs.**

This file is the entry point: routing and hard rules only. Topic details live in the documents below and are not repeated here.

## Reading order

1. Project overview: `README.md` (features, quick start, project structure)
2. Architecture facts: `docs/architecture.md` (processes, IPC contract, device-status pipeline, session lifecycle, packaging)
3. Development & operations: `docs/development.md` (commands, verification gate, Tailwind/beUI workflow and patch checklist, i18n, release)
4. Design system: `docs/design-system.md` (tokens, components, patterns, theme/sound policy); `DESIGN.md` at the repo root is its machine-readable token mirror for coding agents (run `npx @google/design.md lint DESIGN.md` after touching it)
5. Current tasks: `docs/plans/` (status, work items, acceptance)
6. Index of all documentation: `docs/README.md`

Reference only: `doc/` is vendored **scrcpy upstream** documentation (tunnels, build, camera, …), not project documentation. `.devflow/` holds work records (review notes, handoffs) and is gitignored.

## What this project is

iScrcpy is an **Electron + React** desktop UI around bundled **scrcpy 5.x** and ADB: device list, screen mirroring, session recording, camera source, file manager, i18n.

| Area | Location |
|------|----------|
| Main process | `electron/main.ts` |
| Scrcpy argv builder (pure, unit-tested) | `electron/scrcpyArgs.ts` |
| Session override merge (pure) | `electron/sessionOverrides.ts` |
| Renderer | `src/` (React 19, Tailwind 4, beUI) |
| beUI vendored sources | `src/components/motion/`, `src/lib/` |
| Bundled binaries | `app/win`, `app/mac`, `app/linux` |

## Scrcpy CLI rules (hard)

1. **All launch paths** must use `buildScrcpyArgs()` from `electron/scrcpyArgs.ts`. Do not copy-paste argv construction in individual IPC handlers.
2. **Never** pass obsolete or unknown flags to scrcpy. Especially:
   - **`--record-audio`**: scrcpy 4.x/5.x exits with `unknown option`. Whether a recording has audio depends on the **audio stream** (omit `--no-audio`), not this flag.
   - **`--tunnel-forward`**: does not exist in scrcpy 4.x/5.x either. Forward tunnel mode must pass **`--force-adb-forward`** (see `doc/tunnels.md`).
3. **Camera video** must include `--video-source=camera` (display-settings camera mode, toggle-camera, and independent start-camera). Screen-only mirror paths must **not** force a camera source.
4. **`bitrateMode` (VBR/CBR)**: scrcpy 5.x has **no** simple CLI mapping. `buildScrcpyArgs` must **not** emit cbr/vbr-related flags. The UI control is disabled and labeled unsupported; the field is kept only for settings compatibility.
5. After changing flags, verify at least:
   - Run bundled `scrcpy --help` and confirm the flag exists;
   - For risky flags, run `scrcpy --that-flag` and ensure it is not `unknown option`;
   - Run `npm run test:args` (imports the real `buildScrcpyArgs` / session helpers).
6. **Hardware decoding** (`--hwdec`, scrcpy 5.0+): the GUI exposes only `auto` (default, emits no flag) and `disabled`. `buildScrcpyArgs` whitelists `auto`/`disabled`/`vaapi`/`d3d11va`/`videotoolbox` and ignores anything else. It must be emitted on **every** launch path, including the independent camera window (`cameraOnly`).

## Settings vs session state

| Concept | Persisted? | Notes |
|---------|------------|--------|
| Auto-record `settings.display.record` | Yes (Display settings save) | Only the Display page “auto-record” toggle; **card session recording must not rewrite this** |
| Session record start/stop | No (in-memory Map) | `deviceSessionOverrides.forceRecord` true/false; merge via `beginIntentionalRestart` **before** kill; process exit must **not** clear the Map during intentional restart (`preserveSessionOnExit`) |
| Session audio / camera overrides | No (same Map) | `onProcessExitMaybeClearSession` clears only when not in an intentional restart |
| Global `enableAudio` preference | Yes | Saved from settings |
| Card audio toggle | Session override | Restarts scrcpy with session `enableAudio`; do not persist solely for card toggles |
| `recordAudio` setting field | May be stored | Compatibility only; **must not** become `--record-audio`. Enabling it should keep the audio stream on |

**Restart order (required):**  
`beginIntentionalRestart` → `stopTrackedProcess({ forRestart: true })` → spawn → `endIntentionalRestart`.  
Do **not** kill then merge.

## Device status rules

1. After a **successful non-empty** ADB list: merge into the store and **end** that load. Do not run a second “confirm empty” poll that bulk-marks everything offline.
2. Bulk-mark known devices offline **only** after retries are exhausted and the attempt still failed or returned empty.
3. If USB is briefly missing from `adb devices`, prefer last known status; device-tracker `remove` is one authority for offline.
4. `mirroringDevices` / `recordingDevices` / `cameraDevices` are renderer session state; process death must update them via IPC (`scrcpy-exit` / `camera-exit`).

## Process lifecycle

1. Stop scrcpy/camera processes **only** through `terminateProcess` / `stopTrackedProcess` in `electron/main.ts`.
2. **Do not** scatter bare `taskkill` / `tasklist` in record / audio / camera handlers (Windows specifics stay inside the shared terminate / `isProcessRunning` helpers).
3. Liveness checks use `isProcessRunning` (cross-platform); do not hard-code `tasklist` on the connect path.
4. Mirror processes: `deviceProcesses`. Independent camera: `cameraProcesses`. Do not mix the maps.

## UI rules (hard)

1. **beUI components only** for visible controls (`src/components/motion/`). Do not introduce native `<button>`/`<input>`/`<select>` styling or a second component library.
2. **Tailwind entry is `@import "tailwindcss"`** in `src/styles/index.css`. Never reintroduce `@tailwind base/components/utilities` (v3 directives stop scanning new files in 4.x) or a v3 `tailwind.config.js`.
3. `src/styles/index.css` holds **tokens only** (`:root` light, `.dark` dark, `@theme inline`, beUI utilities, reduced-motion). No component CSS, no BEM classes, no hex/rgb or inline `style` in `src/pages` / `src/components` (CSS-variable objects are the only inline style allowed).
4. `src/components/motion/**` and `src/lib/**` are **vendored beUI sources with project patches**. After `npx shadcn@latest add @beui/<slug> --overwrite`, re-apply every patch in the table in `docs/development.md` and diff `index.css` (the installer rewrites `--success`/`--warning`).
5. No native `title=` for hover hints; use beUI `Tooltip`. `TooltipTrigger` and `DropdownMenuTrigger` cannot nest — anchor on a wrapping `<span>`.
6. Persistent motion inside `MorphingModal`/`DropdownMenu` must be CSS keyframes; motion `repeat: Infinity` under `AnimatePresence initial={false}` never loops.
7. Sound props are `useSoundSettings().enabled`, never a literal; sounds default off.
8. Project is **React 19**. Do not re-add React 18 shims (`inert` string form, readonly-ref casts, `react-inert.d.ts`); beUI and `motion` target 19.
9. Every new i18n key ships in all 7 locales and passes `node scripts/check-i18n-keys.mjs`.
10. The project is dark by default; `:root` is light and `.dark` is dark. Keep `index.html`'s pre-paint script and `src/lib/theme.tsx` on the same `localStorage.theme` key.

## Change discipline

- Prefer minimal correct diffs; do not opportunistically refactor dual packaging (forge vs electron-builder), wholesale i18n polish, or file-manager security redesigns unless the task asks for it.
- Do not `git commit` or force-push unless the maintainer explicitly requests it.

## i18n

- User-facing strings live under `src/i18n/locales/*.json`.
- New keys must be translated for **all** supported locales (not English-only placeholders outside `en-US`).
- `fallbackLng` is `zh-CN` in app config; still ship proper translations per language file.

## Verification

The full gate (types → lint → unit tests → build → packaged checks) and the per-change matrix live in `docs/development.md`. Minimum for any handoff:

```text
npx tsc --noEmit -p tsconfig.json && npx tsc --noEmit -p tsconfig.electron.json
npm run lint        # 0 errors
npm run test:args   # imports the real buildScrcpyArgs / session helpers
npm run build
```

Scrcpy flag changes additionally need `app/win/scrcpy.exe --help` to list every emitted flag (no `--record-audio`, no `--tunnel-forward`). Camera work: every camera-intent path includes `video-source=camera`; screen paths do not force camera. UI changes are accepted by the user looking at the running app; production-only behaviour is checked on a packaged build.

## Common pitfalls (from past audits)

- Major scrcpy upgrades break old flags → always check the **bundled binary**, not only old CHANGELOG lines.
- Duplicated argv builders → one branch fixed, another still broken → keep a single `buildScrcpyArgs`.
- `loadDevices` success then a second empty poll → UI flash-offline for all devices.
- Session recording writing `settings.display.record = true/false` → corrupts the user’s auto-record preference.
- Killing scrcpy **before** merging session overrides → exit handler clears the Map → next toggle drops session record.
- `npx shadcn add --overwrite` resets every patched beUI file and rewrites `index.css` tokens → re-apply the `docs/development.md` patch table before declaring an install done.
- A dev server started before a CSS-pipeline change serves a stale Tailwind scan → restart `npm run dev`; trust `npm run build`, not HMR, for "is this class generated".
- Diagnosing animation freezes from a hidden `BrowserWindow` or from Windows registry keys gives false positives → reproduce in a visible window with the real compiled CSS (`docs/development.md` → "Diagnosing animation problems").
- `adb shell rm -rf -- <path>` with the path as separate argv: adb joins the words and the **device** shell splits them again, so a name with a space was cut in two, `rm -f` on the halves exited 0 and the UI said "deleted" (1.5.0). Send one quoted word (`quoteForDeviceShell`); never strip characters out of a path (`sanitizeDevicePath` did, silently pointing at another file).

## Tests

- `npm run test:args` runs `electron/scrcpyArgs.test.ts`, `electron/sessionOverrides.test.ts`, `electron/windowColour.test.ts` (pins the window colour that lives in `main.ts`, `index.html` and `index.css`), `electron/cspHash.test.ts` (the inline theme script's CSP hash must be line-ending independent, or packaged builds silently drop the script) and `electron/shellQuote.test.ts` (a device path reaches `adb shell` as one quoted word; `main.ts` never rewrites a path).
- Tests must **import** the shipped modules; do not reimplement the builder inside the test.
- Without a real device: arg unit tests + CLI help/grep are enough to guard unknown-option regressions; full hardware E2E is not the default gate for this repo.

## Documentation maintenance

- One fact, one current source (see `docs/README.md`). Update the owning document in the same change that changes the behaviour; code-only changes are incomplete.
- New or moved documents must be registered in the reading order above and in `docs/README.md`; relative links only; delete inbound links when removing a document.
- Do not create optional documents (ADR, runtime, archive) without real content, and do not create empty templates.
