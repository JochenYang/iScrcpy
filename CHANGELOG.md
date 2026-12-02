# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.5.1] - 2026-12-02

### Fixed

- File manager: deleting a file or folder whose name contains a space showed "deleted" but left it on the device. `adb shell` joins its arguments and the device shell splits them again, so the path was cut at the space and `rm -f` on the halves exited 0. The path now travels as one quoted word (`electron/shellQuote.ts`, unit-tested against spaces, quotes and shell metacharacters); creating a folder with spaces is fixed the same way
- Device paths are no longer "sanitized" by stripping characters such as `(`, `)` or `$` out of them, which silently pointed the operation at a different file. Upload and download pass the path through unchanged

## [1.5.0] - 2026-12-02

### Changed

- Pages and the Display settings tabs: the selected panel enters from the side of the chosen tab instead of switching instantly; the hidden page still leaves at once, so kept-alive pages never remount
- The file manager grows out of the folder button on the device card — panel and content together, on the shared-surface spring — and folds back into it; while it is opening the list area holds still, and directory listings slide in by folder depth (a deeper folder from the right, ancestors from the left)
- Dialogs (close confirmation, update check, new folder, clear logs) grow out of the button that opened them and fold back into it; a close confirmation opened with Alt+F4 returns focus to the window's close button
- Device card controls join and leave with a short glide instead of jumping; a removed card shrinks out and the cards below slide up; the status badge morphs its label letter by letter
- The "add Wi-Fi device" button expands into its input row and folds back into the button, which receives focus again
- Every new transition drops travel and scaling under the OS reduced-motion setting and keeps keyboard focus returning to the control that started it

## [1.4.5] - 2026-12-01

### Changed

- The update dialog renders release notes as formatted text (section headings, bullet lists, inline code and bold) instead of raw markdown; the GitHub Release body keeps the same markdown
- The startup splash shows a slogan under the wordmark ("投屏、录制、操控，一站到位" / "Mirror, record, control — all in one place") in the OS language, fading in 0.6 s after the wordmark; the seven strings live with the other i18n strings (`app.slogan`) and are injected into the pre-bundle splash by the build

### Fixed

- Light-theme installs still flashed one dark frame at launch in 1.4.4: the inline theme script never ran in the packaged build. Its CSP sha256 was computed over the file's CRLF bytes, while the browser hashes the script after the parser normalises line endings to LF, so the mismatch made CSP block the script and the hardcoded `dark` class stayed until React mounted. The hash is now taken over LF-normalised text (`electron/cspHash.ts`, unit-tested against both line endings and verified on a build from a CRLF checkout), the build fails if the written `index.html` carries any other hash, and CSP refusals are logged by the main process. `index.html` no longer hardcodes a theme class: until the script sets one, `html` and `body` stay transparent and the theme-aware window colour shows, so the first frame is right even if the script is ever blocked again. Verified on a packaged build with a CDP screencast: frame 1 white in light theme, `#181825` in dark theme

## [1.4.4] - 2026-12-01

### Fixed

- Light-theme users saw a dark frame for ~100 ms at every launch: Blink painted the page right after parsing the stylesheet, before the inline theme script removed the hardcoded `dark` class. The script now precedes the stylesheet, so the class is already right when anything can paint (verified with a compositor-frame screencast: frame 1 is now the saved theme)

## [1.4.3] - 2026-12-01

### Changed

- Display settings segment switch no longer remounts the pane or re-renders the whole page (beUI `TabsContent` patched to keep one mounted panel; Tabs left uncontrolled): the ~300 ms long frame per switch in development is gone, leaving only the native layout of the shown pane
- File manager list is virtualized (`@tanstack/react-virtual`): thousands of entries render only the visible rows, and navigating keeps the current list on screen with a toolbar loader instead of unmounting to a centred spinner (first load only)
- Mute and record toggles apply immediately and roll back on failure, instead of waiting for the scrcpy restart

### Fixed

- Mirror card controls now keep one persistent `Button` and morph their label with `TextMorph` (same idiom as Display settings save): 开始投屏 → 已开始投屏 (1.2 s, or as soon as the app is visible again if scrcpy's window took focus) → 断开投屏 → 已停止投屏 (until the stop request settles). No "starting…" step, no component swap mid-rebound, fixed width so the row never reflows; the stop button has a visible destructive hover
- Stopping mirroring shows one toast again: the renderer removes the mirroring state before the IPC (so the exit listener skips its toast) and the redundant explicit `scrcpy-exit` send was removed; no device list re-fetch on stop, so the toast does not hitch
- Every button shows the same keyboard focus ring; the Display settings segment tabs are focusable
- Toasts sit below the title bar and error toasts stay 6 s
- Logs page asks for confirmation in a beUI dialog instead of the native box, and changing the log level no longer drops keyboard focus
- Encoder loading no longer pushes the field down; virtual display inputs shake only after the field is left

## [1.4.2] - 2026-12-01

### Changed

- Production renderer bundle is minified (electron-vite leaves it unminified by default): 1.9 MB → 0.85 MB, first render ~20 % sooner (≈400 ms → ≈330 ms after page load on the dev machine)

### Fixed

- The window colour now follows the saved theme (mirrored into settings on every toggle), so light-theme users no longer see a dark flash between the window appearing and the first frame
- Hovering over the interface while the startup splash is up no longer opens tooltips behind it
- Dev server and dev window use the IPv4 loopback (`127.0.0.1:5173`, `strictPort`) explicitly: `localhost` resolves to `::1` first, and when IPv6 loopback is blocked Electron got `ERR_CONNECTION_REFUSED` and a blank window

## [1.4.1] - 2026-12-01

### Added

- Startup splash: the window opens on a breathing logo and a shimmer wordmark in the saved theme (painted before React mounts) and crossfades into the app on the first render, instead of a blank dark page

## [1.4.0] - 2026-12-01

### Changed

- UI rebuilt on beUI (shadcn registry) with Tailwind CSS 4 and `motion`; `src/styles/index.css` now holds design tokens only (no component CSS). Light/dark theme switch in the title bar (dark by default), optional interface sounds (off by default), beUI sidebar/tooltips/dialogs/toasts and micro-interactions (refresh, status, mute, download, save morph, copy, inline delete)
- Upgraded to React 19 (`react`, `react-dom`, `@types/react`); `next-themes` replaced by a small in-repo theme provider
- Device status now follows ADB tracker `add`/`change`/`remove` events with a closed `DeviceStatus` union; IPC listeners are mounted once at app level; stale devices flip to offline after a 15 s grace window; startup validates persisted history against ADB
- All child processes are started through `execFile`/`spawn` argument arrays; settings-derived scrcpy/adb paths are no longer interpolated into shell strings
- Production builds remove Electron's default menu, set `devTools: false` and block DevTools chords
- Production builds ship a Content-Security-Policy (`default-src 'none'`; scripts only from the bundle plus the hashed pre-paint theme script); the window refuses navigation away from the app, new windows and webviews, and `open-external` accepts http(s) URLs only
- Display settings are grouped into four segment panes (video & audio, input & window, recording, display & camera) with the command preview below
- Update downloads are checked against the `sha256` in `version.json` when the manifest carries one (deleted on mismatch; older manifests are accepted with a logged warning)
- Dependencies: Electron 39.8.10, `node-forge` 1.4.4 (closes two Forge advisories), `@devicefarmer/adbkit` 3.3.9, `i18next` 25.10 / `react-i18next` 16.6
- Update checks and installer downloads fall back to the gh-proxy.com GitHub mirror when GitHub is unreachable (Server settings → Download mirror: automatic / direct / always via mirror)

### Fixed

- `npm run lint` runs again: `eslint.config.js` used its rule sets before declaring them, never loaded the TypeScript parser and referenced the uninstalled `eslint-plugin-react`; the script also passed the flat-config-invalid `--ext` flag. Errors now block, the 64 pre-existing `no-explicit-any` warnings do not
- Fixed the syntax error in `forge.config.cjs` (unquoted `signature-flags` key)
- Stopping a session recording no longer drops the mute / camera session overrides (restart now merges before killing)
- Quitting while a cleanup is already running waits for it instead of exiting before `taskkill` runs
- Reconnecting a device that already has a mirror process stops the old process first so it cannot orphan the new one
- File manager listings no longer run `readlink` / `stat` through the device shell (adbkit `stat` instead), so file names with quotes or newlines cannot break the listing
- ADB tracker add / remove / state events now reach the renderer (the preload handed over the raw IPC event instead of the payload), so plugging or unplugging shows within ~100 ms instead of on the next 10 s poll

### Added

- Missing i18n keys: `devices.toast.cameraStarted` / `cameraStopped` for es-ES, fr-FR, ja-JP, ko-KR, tr-TR, and `encoding.clickToRetry` for all locales
- Camera facing selector (front / back / external); the independent camera window honours the audio preference
- scrcpy 5.0.1 flags exposed in Display settings via `buildScrcpyArgs()`: `--keyboard` / `--mouse` (SDK / UHID / AOA), `--audio-source` (output / playback / mic) with `--audio-dup`, `-S` / `--power-off-on-close`, `--record-format` / `--record-orientation` (recordings now default to crash-safe MKV; a custom path naming another container is renamed to match the format), `--no-window` (record only), `--new-display` / `--start-app` / `--display-id`, `--shortcut-mod`, and `--verbosity` / `--print-fps` on Server settings
- `list-cameras` / `list-displays` IPC handlers and "Read from Device" buttons, so camera and display ids can be picked from a live device instead of typed by hand
- Project documentation: `docs/README.md` index, `docs/architecture.md`, `docs/development.md`, `docs/design-system.md`, `docs/plans/`

### Removed

- Duplicate `.github/workflow/release.yml` (singular directory; GitHub only reads `.github/workflows/`)
- Unused shadcn skeleton `src/components/ui/`, `tailwind.config.js`, Radix/cva/sonner/`tailwindcss-animate` dependencies

## [1.3.0] - 2026-10-09

### Changed

- Upgraded bundled scrcpy from 4.1 to 5.0.1 (FFmpeg 9.0.2, SDL 3.4.18, adb 37.0.1); FFmpeg DLL names changed (avcodec-63, avformat-63, avutil-61, swresample-7)
- Removed stale compiled copies `electron/main.cjs` / `electron/preload.cjs` (unused duplicates of the TypeScript sources)

### Fixed

- Forward tunnel now passes `--force-adb-forward`; the previous `--tunnel-forward` is not a scrcpy option and made every forward-tunnel launch fail

### Added

- Hardware decoding toggle in Encoding settings (scrcpy 5.0+ `--hwdec`, enabled by default, can be disabled to force software decoding)

## [1.2.9] - 2026-07-19

### Fixed

- Removed obsolete `--record-audio` flag (invalid on scrcpy 4.x; caused launch failures when record audio was enabled)
- Added required `--video-source=camera` for all camera-intent mirror paths
- Fixed device list refresh that could mark all known devices offline after a successful ADB poll
- Session recording no longer mutates the global auto-record display setting
- Session record/audio/camera overrides now survive intentional scrcpy restarts (merge before kill; preserve on exit)
- Quick-action process stop/kill routed through shared cross-platform terminate helpers
- Camera button active state synced via store and `camera-exit` events
- Encoding bitrate mode (VBR/CBR) UI marked unsupported (no scrcpy 4.x CLI mapping); localized strings for all languages

### Added

- Shared pure `buildScrcpyArgs` module with unit tests (`npm run test:args`)
- Per-device session override helpers (`sessionOverrides`) with restart-order tests
- Project `AGENTS.md` (contributor rules for scrcpy args, settings vs session, process lifecycle)

## [1.2.8] - 2026-07-13

### Changed

- Upgraded scrcpy from 4.0 to 4.1 (FFmpeg 8.1.2, SDL 3.4.12, libusb 1.0.30)

### Added

- Added `--ignore-video-encoder-constraints` toggle in encoding settings (scrcpy v4.1)
- Added VP8 and VP9 video codec support in encoding settings

## [1.2.7] - 2026-05-13

### Changed

- Upgraded scrcpy from 3.3.4 to 4.0 (SDL3, FFmpeg 8.1.1, ADB 37.0.0)
- Enabled `--record-audio` support for recording with audio

### Added

- Added audio recording support (`--record-audio`)

## [1.2.6] - 2026-04-27

### Fixed

- Fixed macOS/Linux process termination not working properly - now uses process.kill() instead of ineffective pkill command
- Fixed isProcessRunning always returning true on non-Windows platforms - now properly checks process existence using kill -0
- Fixed tray translation language path incorrectly pointing to resourcesPath - now correctly uses app.getPath("userData")
- Fixed device connection state update missing error handling - now properly catches and logs async errors
- Removed dead code calling non-existent IPC handler in preload.ts

### Changed

- Updated .gitignore to exclude session and workspace-specific files
- Fixed .vscode typo in .gitignore

## [1.2.5] - 2026-02-17

### Fixed

- Fixed device status flickering to offline during app startup - now only updates when state actually changes
- Fixed device status not updating after auto-connect - now properly notifies frontend on successful connection
- Fixed device status becoming offline on page refresh - frontend now preserves last known state
- Fixed tracker add/remove events sending incomplete device data - now includes proper name, type, and status fields
- Fixed auto-connect not working for previously connected devices - now connects devices with isConnected=true

### Changed

- Device state synchronization: only notifies frontend when there's an actual state change (no intermediate states)
- Auto-connect now targets previously connected devices (isConnected=true) instead of just autoConnect=true
- Improved startup sequence: ADB server starts first, then tracker initializes, then auto-connect runs
- Added notifiedDevices set to prevent duplicate notifications to frontend

## [1.2.4] - 2026-02-11

### Fixed

- Fixed race condition in device loading when rapidly refreshing device list
- Added concurrency control to prevent state overwrite from simultaneous loadDevice calls
- Fixed IPC listener cleanup using removeAllListeners which could accidentally remove other component listeners
- Improved listener management with listenerMap for precise cleanup
- Fixed WiFi device auto-reconnect timing issue - now waits 10 seconds after disconnect before attempting reconnect
- Added 2-second delay before WiFi reconnect to prevent triggering during network instability
- Fixed TypeScript type error in preload.ts listener callback type

### Changed

- Device auto-reconnect now only triggers on manual refresh, not immediately after disconnect
- WiFi devices must be previously connected before attempting reconnect

## [1.2.3] - 2026-01-23

### Fixed

- Fixed device connection status not updating when device disconnects (WiFi/USB)
- Fixed stale "connected" status persisting after device disconnection
- Device status now updates immediately when device tracker detects disconnect event
- Fixed device status not updating on visibility change (tab switch)
- Fixed ADB daemon failure not clearing connected devices state

### Changed

- Optimized startup: device status restored from history immediately, no initial ADB poll
- Device connection state now determined by ADB only when status actually changes
- WiFi devices now mark as offline after 5 seconds of disconnection timeout
- Postinstall script changed from `electron-vite postinstall` to `electron-vite build`

## [1.2.2] - 2026-01-16

### Fixed

- Fixed custom settings (FPS, Bitrate, Resolution) not synchronizing immediately when switching to "Custom" mode in Display settings
- Improved "Custom" option visibility in dropdown menus by adding explicit labels
- Completed "Custom" label translations across all supported languages (ES, FR, JA, KO, TR)

## [1.2.1] - 2026-01-16

### Fixed

- Fixed scrcpy launch parameters missing `--video-encoder` and `--audio-encoder`, ensuring selected hardware encoders are actually used
- Fixed video encoder list not showing in Encoding settings when no device is initially detected (added persistent dropdown with lazy loading)

## [1.2.0] - 2026-01-15

### Fixed

- Fixed several empty catch blocks across Electron main process for better error traceability
- Fixed Set serialization issues in device storage affecting state persistence
- Fixed TypeError in DeviceCard/DevicePage by migrating from Set.has() to Array.includes()
- Fixed GitHub Actions build failure on macOS by disabling mandatory code signing requirements
- Improved error handling by replacing `any` types with `unknown` and adding proper type checks

### Changed

- Converted synchronous file writes to asynchronous debounced writes to prevent blocking the main process
- Optimized device polling interval (increased from 5s to 10s) to reduce CPU and network usage
- Extracted hardcoded configuration values (polling intervals, log retention) into maintainable constants

### Performance

- Optimized React rendering in DevicePage using useMemo for derived device lists
- Wrapped event handlers in useCallback to prevent unnecessary child component re-renders
- Cached scrcpy command preview calculation using useMemo

## [1.1.10] - 2026-01-13

### Fixed

- Fixed toast notifications showing previous language after switching app language
- Fixed ADB processes not being killed on app quit (cleanup was skipped due to race condition)
- Removed redundant isCleaningUp flag setting in quit-app handler

## [1.1.9] - 2026-01-11

### Fixed

- Fixed duplicate toast notifications when stopping mirroring (toast appeared twice in different languages)
- Toast now properly prevents overlapping when triggered rapidly
- Unified toast implementation across DevicePage and DeviceCard components

### Added

- Added shared toast utility with type support (success, error, warning, info)
- Toast styles now support different visual types with proper theme colors

## [1.1.8] - 2026-01-09

### Added

- Added hardware encoder selection support for improved WiFi streaming performance
- Users can now select from available device encoders via dropdown menu
- Recommended hardware encoders (c2.qti._, OMX.qcom._) are marked with ★ indicator
- Encoder info display shows current selected encoder name
- Click-to-load approach (encoders load on dropdown click for better UX)
- Added multi-language translations for encoder UI (7 languages)

### Fixed

- Fixed saved encoder value not displaying after page reload
- Fixed encoder parsing issue when loading saved settings
- Removed debug console.log statements from EncodingPage component

### Changed

- Updated videoEncoder description text to guide users to hardware encoder selection
- Improved encoder loading UX with toast notification when encoders are loaded
- Encoder selection now uses "codec & encoder" format internally for better compatibility

## [1.1.7] - 2026-01-08

### Fixed

- Fixed custom resolution/frameRate/bitrate not persisting after restart (state management bug)
- Fixed custom resolution label showing "Max Resolution" instead of "Custom Resolution"
- Fixed installer file deletion failing on Windows due to file locking
- Changed default video buffer to 0 (disabled for real-time mirroring)
- Fixed resolution custom option not showing input box

### Changed

- Removed auto-generation of version.json during release workflow (manual update required)
- Optimized event listener binding in DevicePage (bind once instead of re-binding on state changes)
- Optimized startup process: parallel ADB start and device tracker initialization
- Reduced auto-connect delay from 500ms to 300ms

## [1.1.6] - 2026-01-07

### Fixed

- Fixed scrcpy startup failure due to incorrect buffer parameter (changed from --buffer to --video-buffer)
- Fixed settings saving outputting duplicate log entries (optimized to single file write)

### Added

- Added Video Buffer setting for smoother playback on high-resolution or unstable networks
- Added multi-language support for Video Buffer UI (7 languages)
- Added improved command preview showing all active scrcpy parameters

### Changed

- Changed default Video Buffer to 0 for real-time mirroring (no additional latency)
- Optimized settings save to use batch operation for display and encoding settings
- Improved label and icon spacing in form groups for better visual appearance
- Updated all comments to English for codebase consistency

### Performance

- Added React.memo to DeviceCard component to prevent unnecessary re-renders during polling
- DeviceCard now only re-renders when device props or connection status actually changes

### Fixed

- Fixed app startup failure in production environment
- Fixed ADB daemon not starting properly causing "cannot connect to daemon" error
- Fixed missing IPC handlers (quit-app, onQuitAnimation) causing renderer errors
- Fixed device tracker initialization failing when ADB not ready

### Changed

- Changed ADB server startup to use exec() instead of spawn() with unref() for reliable startup
- Changed startup sequence: show window → start ADB → init tracker → auto-connect
- Simplified ADB server ready logic by removing caching mechanism

### Added

- Added startAdbServer() function that properly waits for ADB to start

## [1.1.4] - 2026-01-07

### Fixed

- Fixed device status flicker on startup (devices now show persisted state immediately)
- Fixed log level not being respected in production environment
- Fixed ADB server ready polling issue (prevented repeated `adb start-server` calls)
- Fixed device tracker initialization timing issue
- Fixed quit animation not displaying when closing app

### Changed

- Optimized startup speed - window now displays immediately while ADB starts in background
- Device tracker now initializes after ADB is ready to prevent connection errors
- Device status merge logic improved - current device status takes priority over historical data
- Persisted storage now only saves device metadata (id, name, type), not status
- Loading indicator now displays immediately on startup
- Auto-reconnect WiFi devices only on manual refresh, not on every startup

### Added

- Added quit termination animation with spinner
- Added multi-language support for termination messages (7 languages)
- Added device detection loading indicator with translations
- Added device removed toast message with translations

### Refactored

- Refactored `ensureAdbServerReady()` to use spawn() and prevent concurrent launches
- Added retry mechanism for device loading with exponential backoff

## [1.1.3] - 2026-01-06

### Fixed

- Fixed device status flicker on startup (devices now show persisted state immediately)
- Fixed log level not being respected in production environment

### Changed

- Device tracker now initializes after window is shown to prevent status flicker
- Log level filtering now properly respects user settings in production mode

## [1.1.2] - 2026-01-06

### Security

- Added command injection protection for file operations (delete, create folder)
- Added path traversal protection for file downloads
- Restricted test mode to non-production environments only
- Added input validation for device IDs and file paths

### Fixed

- Fixed potential command injection vulnerabilities in file manager operations
- Fixed path traversal vulnerability in download functionality
- Fixed resource leak issue with unchecked intervals

### Changed

- Update downloads now save to desktop for easy manual cleanup
- Improved process termination logic with graceful fallback
- All timeout values are now configurable constants

### Refactored

- Unified process termination function to reduce code duplication
- Added interval tracking system to prevent resource leaks
- Added security utility functions (sanitizeDevicePath, validateSavePath, isValidDeviceId)

## [1.1.1] - 2026-01-06

### Fixed

- Fixed tray right-click exit not responding
- Fixed tray icon residue after exit
- Fixed context menu not displaying on second right-click
- Fixed 4 iscrcpy processes remaining after exit
- Optimized exit flow to use app.exit(0) for direct exit

### Changed

- WiFi device connection state is now persisted (maintains connection status after app restart)
- Renamed "build" folder to "icons" for clearer resource organization

### Refactored

- Unified exit flow across all exit scenarios (tray quit, window close, X button)
- Simplified mainWindow.on("closed") handler
- Simplified will-quit handler to prevent duplicate cleanup
- Removed duplicate process cleanup logic

## [1.1.0] - 2026-01-05

### Fixed

- Fixed app not exiting properly after clicking "Install Update" in packaged mode
- Fixed infinite loop when quitting app (will-quit event triggered multiple times)
- Removed 1-hour time limit for installer cleanup (now deletes unconditionally)

### Changed

- Optimized update installation flow: destroy window → delay → exit
- Improved process cleanup to prevent duplicate cleanup calls
- Simplified installer deletion logic for more reliable cleanup

## [1.0.9] - 2026-01-05

### Fixed

- Fixed file download encoding issues on Windows (Chinese system)
- Fixed false offline status when device tracker reports "offline" before ADB confirms
- File download and upload now use spawn instead of exec to avoid shell encoding problems
- Device status is now verified with adb devices before marking as offline

### Added

- Added real-time device tracking using adbkit's trackDevices() for instant status updates
- Device status now updates immediately when devices connect or disconnect
- WiFi devices now show actual device name (e.g., "PJD110") instead of IP address after connection

### Changed

- Device offline detection now requires ADB confirmation to prevent false status updates

## [1.0.8] - 2026-01-04

### Fixed

- Fixed app not closing during update installation in development mode
- Application now properly quits before installer starts

### Added

- Added automatic cleanup of all subprocesses before update installation (scrcpy, ADB, camera)
- Added automatic deletion of installer files after successful installation
- Installer files are automatically removed on next app launch (after 1 hour)

## [1.0.7] - 2026-01-02

### Fixed

- Fixed WiFi device status not updating after app restart
- WiFi devices now auto-reconnect when app restarts and ADB server resets
- USB devices are now immediately marked as offline when disconnected
- WiFi devices maintain their status when temporarily undetected by ADB

### Changed

- Device status logic: always update from ADB response
- Device list rendering: merge knownDevices with current devices for accurate status
- Tray menu logging now uses debug level to match software log level settings

### Docs

- Redesigned README header with logo and platform badges
- Updated project structure documentation to match actual codebase
- Added interface screenshot above features section

## [1.0.6] - 2026-01-01

### Added

- Added device removal feature - users can now remove devices from the list
- USB devices will automatically reappear when USB is connected after removal
- WiFi devices remain removed until manually reconnected via IP input or "Enable Wifi" button
- Tray menu and tooltip now support multi-language translations (7 languages)
- Development mode logging always shows info level and above

### Fixed

- Fixed display resolution max-size values for scrcpy to use correct dimensions
- Fixed device removal logic to properly handle both USB and WiFi devices
- Fixed tray menu translations not updating in development mode

### Changed

- Development mode: tray translations always log info level and above regardless of user settings

## [1.0.5] - 2025-12-29

### Fixed

- Fixed update dialog crash when displaying multilingual release notes
- Update dialog now properly handles releaseNotes as object with multiple languages
- Added automatic language detection based on user's current locale

## [1.0.4] - 2025-12-29

### Changed

- Switched update checking from GitHub API to GitHub Pages to avoid rate limit errors
- Update check now uses static version.json file for better reliability
- Added automatic version.json deployment to gh-pages during release

### Fixed

- Fixed update check 403 error caused by GitHub API rate limiting

## [1.0.3] - 2025-12-28

### Fixed

- Fixed update download functionality with progress display
- Fixed visit release page to open correct URL
- Added common translations for all languages
- Added GitHub token support for API rate limit
- Improved download progress communication between main and renderer processes

## [1.0.2] - 2025-12-28

### Fixed

- Fixed update download speed issue by using electron-dl library
- Improved GitHub Actions release workflow changelog extraction

## [1.0.1] - 2025-12-28

### Added

- File manager for Android devices (list, download, upload, delete, create folder)
- APK installation support for connected devices
- Auto-update checking from GitHub releases
- Custom update dialog with download and install functionality
- System tray icon with context menu
- Close confirmation dialog with minimize-to-tray option

### Changed

- Rename SettingsPage to LogsPage for accuracy
- Improved file size display in file manager
- Multiple UI improvements and bug fixes

### Fixed

- Various bug fixes and stability improvements

## [1.0.0] - 2025-12-23

### Added

- Initial release
- Multi-language support (7 languages)
- USB and WiFi device connection
- Display settings (resolution, bitrate, frame rate)
- Recording functionality with time limit
- Camera mirroring support
- Window options (borderless, screensaver disable)
- Encoding settings
- Server configuration
- Modern dark theme UI
- Real-time device monitoring
- Custom window controls

### Changed

- Improved device detection
- Optimized recording performance

### Fixed

- Various bug fixes

## Supported Languages

- English (en-US)
- Simplified Chinese (zh-CN)
- Japanese (ja-JP)
- Korean (ko-KR)
- Spanish (es-ES)
- French (fr-FR)
- Turkish (tr-TR)
