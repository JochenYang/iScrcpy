# Architecture

Current facts about how iScrcpy is put together. One source of truth for layering,
process boundaries, IPC contracts and lifecycle rules; history lives in
`docs/plans/` and `CHANGELOG.md`.

## Stack

| Layer | Choice |
|---|---|
| Desktop runtime | Electron 39 (main / preload / renderer) |
| Renderer | React 19, TypeScript, Vite 5 via `electron-vite` |
| UI | beUI (shadcn registry, source copied into `src/components/motion/` + `src/lib/`), Tailwind CSS 4, `motion` |
| State | zustand (`persist` for device history), React context for theme / sounds |
| Device I/O | bundled `adb` (via `@devicefarmer/adbkit` tracker + `execFile` calls) and bundled `scrcpy 5.0.1` under `app/<platform>/` |
| Packaging | `electron-builder` (primary, `npm run dist:*`); `forge.config.cjs` is legacy and deliberately left alone |

## Processes and trust boundaries

```
┌────────────── main (electron/main.ts) ──────────────┐   ┌──── preload ────┐   ┌──── renderer (src/) ────┐
│ window + tray, IPC handlers, settings.json, logger,  │   │ contextBridge:  │   │ React app               │
│ adbkit tracker, scrcpy/adb child processes, updater  │──▶│ `electronAPI`   │──▶│ useDeviceEvents (App)   │
└──────────────────────────────────────────────────────┘   │ allowlist only  │   │ zustand store, pages    │
                                                          └─────────────────┘   └─────────────────────────┘
```

- `contextIsolation: true`, `nodeIntegration: false`; renderer reaches main only through `electronAPI` (`electron/preload.ts`).
- Every external string that reaches a child process goes through `execFile(bin, [args])` — never an `exec` template string. Device ids are additionally checked with `isValidDeviceId`; device paths with `sanitizeDevicePath` / `validateSavePath` (file manager).
- Production builds remove the default application menu, set `webPreferences.devTools: false`, swallow DevTools chords, and only load the dev server / `openDevTools()` when `!app.isPackaged` (never from `NODE_ENV`).
- Production builds inject a Content-Security-Policy meta into `index.html` (`electron.vite.config.ts`, build only): `default-src 'none'; script-src 'self' 'sha256-…'` — the hash allows the one inline script, the pre-paint theme class — `style-src 'self' 'unsafe-inline'` (motion writes `style` attributes), `img-src/font-src 'self' data:`, `connect-src 'self'`, `object-src`/`base-uri 'none'`. Dev has no CSP because Vite's HMR client and React refresh preamble are inline scripts.
- Navigation guards in `createWindow`: `will-navigate` only allows the app's own URL (dev server or the packaged `index.html`), `setWindowOpenHandler` denies every new window, `will-attach-webview` is prevented; `open-external` accepts http(s) URLs only (other schemes could launch local programs). Verified on a packaged build over CDP: React mounts, `html.dark` is set, no CSP console entries, `location.href` to an external site stays put, `window.open` returns `null`, `openExternal("file:…")` rejects.
- Startup: the window is created hidden and shown on `ready-to-show`, whose first paint is the static splash in `index.html` (theme-coloured page, breathing logo, shimmer wordmark) — no React yet. `App`'s first effect adds `html.app-ready` (CSS crossfade app in / splash out) and removes the splash; `ready-to-show` also kicks off the ADB/tracker bootstrap.

## Device status pipeline

```
adb server ──trackDevices──▶ adbkit tracker ──add/change/remove──▶ sendDeviceChange()
adb server ──"devices -l" (10 s poll, in-flight merged)──▶ loadDevices()            │
                                                                                      ▼
                                               IPC `device-change` {type, device: DeviceInfo}
                                                                                      │
                                                                  `useDeviceEvents()` (mounted once in App)
                                                                                      ▼
                                             zustand: knownDevices (history) / devices (live)
```

- `DeviceStatus` (`src/types/electron.d.ts`) is a closed union: `device | offline | unauthorized | recovery | connecting`. `"connected"` no longer exists; mirroring is a separate session array (`mirroringDevices`).
- `sendDeviceChange` derives `type` (`usb`/`wifi`) from the id, normalizes the raw ADB state, and sends it for all three tracker events. `parseDeviceList` reports every ADB state (unknown → `offline`).
- `loadDevices` collapses concurrent calls onto one promise; devices missing from ADB flip to `offline` after a 15 s grace window (USB jitter); bulk-offline only after retries are exhausted.
- Persisted history is restored on startup only after validating against a fresh `adb devices -l`; the store migrates legacy `"connected"` values to `"device"`.

## Session lifecycle

1. `connect-device` → `buildScrcpyArgs()` (the only argv builder) → `spawn(scrcpy)` → `deviceProcesses`; `scrcpy-started` IPC.
2. Session overrides (record / audio / camera) live in `deviceSessionOverrides` (in-memory). Any restart **must** follow: `beginIntentionalRestart` → `stopTrackedProcess({ forRestart: true })` → spawn → `endIntentionalRestart`. A plain `stopTrackedProcess` lets the exit handler clear the map.
3. Process exit → `scrcpy-exit` / `camera-exit` IPC → renderer drops the id from `mirroringDevices` / `cameraDevices`.
4. Reconnecting an id that already has a process stops the old one first (`forRestart: true`), so a stale monitor cannot orphan the new process.
5. Quit: `cleanupAllProcesses` is single-flight (`cleanupPromise`); `will-quit` calls `preventDefault`, awaits cleanup, then `app.exit(0)`.

## IPC contract (summary)

| Domain | `invoke` channels | Events main → renderer |
|---|---|---|
| Devices | `adb-devices`, `connect-wifi`, `enable-tcpip`, `connect-device`, `disconnect-device`, `get-device-history`, `remove-device-history`, `clear-device-history`, `update-device-auto-connect`, `list-cameras`, `list-displays` | `device-change` |
| Mirror / record / camera | `start-recording`, `stop-recording`, `toggle-audio`, `toggle-camera`, `start-camera`, `stop-camera`, `get-encoders` | `scrcpy-started`, `scrcpy-exit`, `camera-exit` |
| Files | `list-device-files`, `download-device-file`, `upload-file-to-device`, `delete-device-file`, `create-device-folder`, `install-apk` | — |
| Settings / paths | `load-settings`, `save-settings`, `get/set-scrcpy-path`, `get/set-adb-path`, `select-file`, `select-folder`, `open-folder`, `open-logs-folder`, `open-external` | — |
| Versions / logs | `get-version`, `get-app-version`, `get-adb-version`, `get-electron-version`, `get-chrome-version`, `get/set-log-level`, `get-log-stats`, `clear-logs` | — |
| Update | `check-for-updates`, `download-update`, `install-update` | `download-progress` |
| Window / app | `window-minimize/maximize/close`, `request-close-confirm`, `quit-app`, `get-current-lang-and-update-tray` | `show-close-confirm`, `quit-animation` |
| Renderer → main (`send`) | `close-confirm-result`, `language-changed`, `set-tray-translations` | — |

Types for the bridge live in `src/types/electron.d.ts` (single `Window.electronAPI` declaration; do not redeclare it in `vite-env.d.ts`).

## Renderer structure

| Path | Role |
|---|---|
| `src/App.tsx` | shell: `TitleBar`, `Sidebar` (beUI `animated-sidebar`, collapsed state owned here), `SidebarInset`, `useDeviceEvents()`, `CloseConfirmDialog`, `ToastHost` |
| `src/hooks/useDeviceEvents.ts` | App-level IPC bindings + shared `loadDevices` |
| `src/store/deviceStore.ts` | zustand: `knownDevices`, `devices`, session arrays (`mirroring/recording/camera/connecting`), persisted history with migration |
| `src/pages/*` | one file per tab (devices, display, encoding, server, logs, about) |
| `src/components/*` | `TitleBar`, `Sidebar`, `DeviceCard`, `FileManager` (virtualized list via `@tanstack/react-virtual`, 40 px rows, list stays mounted across navigations), dialogs, `ToastHost` |
| `src/components/motion/**`, `src/lib/**` | **beUI registry sources** — treat as vendored third-party code with a short list of project patches (see `docs/development.md`) |
| `src/lib/theme.tsx` | class-based theme provider (replaces next-themes); `:root` light / `.dark` dark, default dark |
| `src/lib/ui-sounds.ts(.tsx)`, `src/lib/sound.tsx` | sound setting store + `SoundProvider` gate (sounds default **off**) |
| `src/utils/toast.ts` → `ToastHost` | toast bus; beUI `AnimatedToastStack` at top-center |
| `src/styles/index.css` | design tokens, `@theme inline` mapping, beUI utilities, reduced-motion — **no component CSS** |
| `src/i18n/locales/*.json` | 7 locales; `scripts/check-i18n-keys.mjs` verifies key presence |

## Packaging and update

- `electron-vite build` emits `out/`; `electron-builder` packages with `app/${os}` and `icons/` as extra resources (see `package.json` `build`). Output name `${productName}-${version}-${os}-${arch}.${ext}`.
- Updates: `version.json` (release notes in 7 locales + per-OS download URLs + optional per-installer `sha256`) is fetched by `check-for-updates`; the installer is downloaded to the desktop with `electron-dl` and opened via `shell.openPath` after cleanup. When the manifest carries a `sha256` for the asset, `download-update` hashes the file and deletes it on mismatch; manifests without the field (≤ 1.3.0) are accepted with a logged warning. There is no code-signature check of the installer itself.
- GitHub mirror: `server.updateMirror` = `auto` (default) / `direct` / `proxy`. `auto` fetches the manifest from GitHub Pages with a 6 s timeout and, on failure, from `raw.githubusercontent.com` through `https://gh-proxy.com/`; the asset download reuses that route (or probes the release URL with `HEAD` first). Only `github.com` / `raw.githubusercontent.com` hosts are ever prefixed and only `…/JochenYang/iScrcpy/releases/download/…` URLs are downloaded, so the mirror cannot be used as an open proxy. GitHub Pages itself is not proxied (gh-proxy.com does not serve `github.io`).
- `doc/` holds vendored **scrcpy upstream** documentation (tunnels, build, camera, …); it is reference material, not project documentation.

## Known constraints

- beUI overlays wrap content in `AnimatePresence initial={false}`, which freezes every motion `repeat: Infinity` animation inside them. Anything that must keep moving inside a modal uses CSS keyframes (`animate-spin`); see `docs/design-system.md`.
- `src/components/motion/**` is re-fetched by `npx shadcn add --overwrite`; the project patches there must be re-applied (checklist in `docs/development.md`).
