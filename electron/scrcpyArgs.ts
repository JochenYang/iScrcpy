/**
 * Pure scrcpy CLI argument builder (no Electron I/O).
 * Used by main-process launch paths and unit tests.
 *
 * Rules (see AGENTS.md):
 * - Never emit obsolete flags such as --record-audio (unknown to scrcpy 4.x/5.x).
 * - Forward tunnel requires --force-adb-forward (--tunnel-forward does not exist).
 * - Camera video requires --video-source=camera.
 * - Session record is a per-call override; do not encode global auto-record mutation here.
 */

export interface ScrcpyDisplaySettings {
  maxSize: number;
  videoBitrate: number;
  frameRate: number;
  buffer?: number;
  alwaysOnTop: boolean;
  fullscreen: boolean;
  stayAwake: boolean;
  enableVideo: boolean;
  enableAudio: boolean;
  /** Persistent auto-record preference (used when forceRecord is undefined). */
  record: boolean;
  recordPath: string;
  recordTimeLimit: number;
  /** Prefer camera as video source when true (unless forceCamera overrides). */
  camera: boolean;
  cameraId: string;
  /**
   * Camera facing when no explicit cameraId is set.
   * Empty/undefined emits no flag so scrcpy picks the first camera
   * (a hardcoded "back" fails on front-only/external-only devices).
   */
  cameraFacing?: "" | "front" | "back" | "external";
  cameraSize: string;
  cameraFps: number;
  windowBorderless: boolean;
  disableScreensaver: boolean;
  /** Input injection mode; "sdk" is scrcpy's default and emits no flag. */
  keyboardMode?: "sdk" | "uhid" | "aoa";
  mouseMode?: "sdk" | "uhid" | "aoa";
  /** Audio capture source; "output" is scrcpy's default and emits no flag. */
  audioSource?: "output" | "playback" | "mic";
  /** Only meaningful with audioSource "playback" (keeps audio playing on the device). */
  audioDup?: boolean;
  /** -S: turn the device screen off as soon as mirroring starts. */
  turnScreenOff?: boolean;
  /** --power-off-on-close: power the device screen off when scrcpy exits. */
  powerOffOnClose?: boolean;
  /** Recording container; defaults to "mkv" (crash-safe) when recording. */
  recordFormat?: "mp4" | "mkv";
  /** Recording rotation; 0 is scrcpy's default and emits no flag. */
  recordOrientation?: 0 | 90 | 180 | 270;
  /** Create a virtual display instead of mirroring the main one. */
  newDisplay?: boolean;
  /** "WxH" or "WxH/dpi"; empty means main display size and density. */
  newDisplaySize?: string;
  /** Android package to start (optional "?" prefix selects by app name prefix). */
  startApp?: string;
  /** --no-window: only emitted while recording (otherwise nothing would show). */
  noWindow?: boolean;
  /** Keyboard shortcut modifier combination; empty keeps scrcpy's default. */
  shortcutMod?: "" | "lctrl" | "rctrl" | "lalt" | "ralt" | "lsuper" | "rsuper";
  /** scrcpy log level; "info" is scrcpy's default and emits no flag. */
  verbosity?: "verbose" | "debug" | "info" | "warn" | "error";
  /** --print-fps: log the current frame rate to stdout. */
  printFps?: boolean;
  /** Mirror a specific device display id instead of the main one. */
  displayId?: string;
  /** Kept for settings compatibility; scrcpy has no --record-audio flag. */
  recordAudio?: boolean;
}

export interface ScrcpyEncodingSettings {
  videoCodec: string;
  videoEncoder?: string;
  audioCodec: string;
  audioEncoder?: string;
  /** UI may still store this; scrcpy 5.x has no CBR/VBR CLI flag — never emit. */
  bitrateMode?: string;
  ignoreVideoEncoderConstraints?: boolean;
  /**
   * Hardware video decoding on the computer (scrcpy 5.0+).
   * "auto" is scrcpy's default and emits no flag; only an explicit override is emitted.
   */
  hwdec?: string;
}

export interface ScrcpyServerSettings {
  tunnelMode: string;
  cleanup: boolean;
}

export interface BuildScrcpyArgsOptions {
  deviceId: string;
  display: ScrcpyDisplaySettings;
  encoding: ScrcpyEncodingSettings;
  server: ScrcpyServerSettings;
  /**
   * Absolute or relative record file path (already resolved by caller).
   * Required when recording is enabled for this launch.
   */
  resolvedRecordPath?: string;
  /**
   * Session override: true force --record; false force no record;
   * undefined → use display.record (auto-record preference).
   */
  forceRecord?: boolean;
  /** Override enableAudio for this launch only (e.g. audio toggle). */
  enableAudio?: boolean;
  /**
   * Override camera video source for this launch.
   * undefined → use display.camera; true force camera; false force display.
   */
  forceCamera?: boolean;
  /**
   * Independent camera window: camera source + optional facing defaults.
   * Implies forceCamera=true and skips most display/window flags that conflict.
   */
  cameraOnly?: boolean;
  /**
   * Platform scrcpy will run on, for flags it refuses per OS. Defaults to
   * `process.platform`; tests pass it explicitly.
   */
  platform?: NodeJS.Platform;
}

/** Valid values for scrcpy --hwdec (5.0+); "auto" is scrcpy's default and emits no flag. */
const HWDEC_MODES = ["auto", "disabled", "vaapi", "d3d11va", "videotoolbox"] as const;

function normalizeHwdec(mode: string | undefined): string | null {
  if (!mode) {
    return null;
  }
  const lower = mode.trim().toLowerCase();
  if (lower === "auto" || !(HWDEC_MODES as readonly string[]).includes(lower)) {
    return null;
  }
  return lower;
}

/** Append --hwdec when an explicit (non-default) decoding mode is configured. */
function pushHwdec(args: string[], mode: string | undefined): void {
  const hwdec = normalizeHwdec(mode);
  if (hwdec) {
    args.push(`--hwdec=${hwdec}`);
  }
}

/** Valid values for scrcpy --camera-facing; anything else (e.g. a tampered settings.json) is dropped. */
const CAMERA_FACINGS = ["front", "back", "external"] as const;

function normalizeCameraFacing(facing: string | undefined): string | null {
  if (!facing) {
    return null;
  }
  const lower = facing.trim().toLowerCase();
  return (CAMERA_FACINGS as readonly string[]).includes(lower) ? lower : null;
}

/**
 * Append camera selection flags shared by every camera launch path.
 * cameraId wins over cameraFacing; with neither, emit nothing so scrcpy
 * selects the first available camera instead of failing on a missing facing.
 */
function pushCameraSelection(args: string[], display: ScrcpyDisplaySettings): void {
  if (display.cameraId) {
    args.push("--camera-id", display.cameraId);
    return;
  }
  const facing = normalizeCameraFacing(display.cameraFacing);
  if (facing) {
    args.push(`--camera-facing=${facing}`);
  }
}

/**
 * Case-insensitive whitelist match. Settings files are untrusted at runtime, so
 * anything not in the list is dropped instead of being forwarded to scrcpy.
 */
function normalizeChoice<T extends string>(
  value: string | undefined,
  allowed: readonly T[]
): T | null {
  if (!value) {
    return null;
  }
  const lower = value.trim().toLowerCase();
  return (allowed as readonly string[]).includes(lower) ? (lower as T) : null;
}

const KEYBOARD_MODES = ["sdk", "uhid", "aoa"] as const;
const MOUSE_MODES = ["sdk", "uhid", "aoa"] as const;
const AUDIO_SOURCES = ["output", "playback", "mic"] as const;
const RECORD_FORMATS = ["mp4", "mkv"] as const;
const SHORTCUT_MODS = ["lctrl", "rctrl", "lalt", "ralt", "lsuper", "rsuper"] as const;
const VERBOSITY_LEVELS = ["verbose", "debug", "info", "warn", "error"] as const;

/** Recording container; missing setting means mkv (crash-safe default). */
function normalizeRecordFormat(value: string | undefined): "mp4" | "mkv" | null {
  if (value === undefined || value.trim() === "") {
    return "mkv";
  }
  return normalizeChoice(value, RECORD_FORMATS);
}

/** Only 90/180/270 are emitted; 0, missing and invalid values keep scrcpy's default. */
function normalizeRecordOrientation(value: number | undefined): number | null {
  return value === 90 || value === 180 || value === 270 ? value : null;
}

/**
 * Empty means "use the main display size and density" (bare --new-display).
 * Returns "" for that case, a canonical "WxH[/dpi]" string when valid, null when invalid.
 */
function normalizeNewDisplaySize(size: string | undefined): string | null {
  if (size === undefined) {
    return "";
  }
  const trimmed = size.trim();
  if (trimmed === "") {
    return "";
  }
  const match = trimmed.match(/^(\d{1,5})[xX](\d{1,5})(?:\/(\d{1,4}))?$/);
  if (!match) {
    return null;
  }
  const dpi = match[3] ? `/${match[3]}` : "";
  return `${match[1]}x${match[2]}${dpi}`;
}

/** Android package name, optionally prefixed by "?" (prefix match by app name). */
function normalizeStartApp(app: string | undefined): string | null {
  if (!app) {
    return null;
  }
  const trimmed = app.trim();
  return /^\??[A-Za-z0-9_.]+$/.test(trimmed) ? trimmed : null;
}

/** Keyboard, mouse and audio source flags shared by every screen launch path. */
function pushInputAndAudio(
  args: string[],
  display: ScrcpyDisplaySettings,
  enableAudio: boolean,
  platform: NodeJS.Platform
): void {
  // scrcpy on Windows: "--keyboard=aoa and --mouse=aoa may only work in OTG mode".
  // The UI never offers AOA there; a settings file edited by hand must not break the launch.
  const aoaAllowed = platform !== "win32";
  const keyboard = normalizeChoice(display.keyboardMode, KEYBOARD_MODES);
  if (keyboard && keyboard !== "sdk" && !(keyboard === "aoa" && !aoaAllowed)) {
    args.push(`--keyboard=${keyboard}`);
  }
  const mouse = normalizeChoice(display.mouseMode, MOUSE_MODES);
  if (mouse && mouse !== "sdk" && !(mouse === "aoa" && !aoaAllowed)) {
    args.push(`--mouse=${mouse}`);
  }
  const audioSource = normalizeChoice(display.audioSource, AUDIO_SOURCES);
  if (audioSource && audioSource !== "output") {
    args.push(`--audio-source=${audioSource}`);
  }
  // --audio-dup is only accepted with --audio-source=playback and audio enabled.
  if (display.audioDup && audioSource === "playback" && enableAudio) {
    args.push("--audio-dup");
  }
}

function normalizeVideoCodec(videoCodec: string): string | null {
  if (!videoCodec || videoCodec === "h264" || videoCodec === "h264 (default)") {
    return null;
  }
  const lower = videoCodec.toLowerCase();
  if (lower.includes("h265") || lower.includes("hevc")) return "h265";
  if (lower.includes("av1")) return "av1";
  if (lower.includes("vp9")) return "vp9";
  if (lower.includes("vp8")) return "vp8";
  return videoCodec;
}

function shouldRecord(display: ScrcpyDisplaySettings, forceRecord?: boolean): boolean {
  if (forceRecord === true) return true;
  if (forceRecord === false) return false;
  return Boolean(display.record);
}

function shouldUseCamera(
  display: ScrcpyDisplaySettings,
  forceCamera?: boolean,
  cameraOnly?: boolean
): boolean {
  if (cameraOnly) return true;
  if (forceCamera === true) return true;
  if (forceCamera === false) return false;
  return Boolean(display.camera);
}

/**
 * Build scrcpy argv (without the executable path).
 * First args are always `-s <deviceId>` (except when deviceId empty — tests only).
 */
export function buildScrcpyArgs(options: BuildScrcpyArgsOptions): string[] {
  const { deviceId, display, encoding, server } = options;
  const args: string[] = [];

  if (deviceId) {
    args.push("-s", deviceId);
  }

  const cameraMode = shouldUseCamera(display, options.forceCamera, options.cameraOnly);
  const enableAudio =
    options.enableAudio !== undefined ? options.enableAudio : display.enableAudio;

  if (options.cameraOnly) {
    args.push("--video-source=camera");
    pushCameraSelection(args, display);
    if (display.cameraSize) {
      args.push("--camera-size", display.cameraSize);
    }
    if (display.cameraFps && display.cameraFps !== 30) {
      args.push("--camera-fps", String(display.cameraFps));
    }
    if (!enableAudio) args.push("--no-audio");
    pushHwdec(args, encoding.hwdec);
    if (server.tunnelMode === "forward") args.push("--force-adb-forward");
    if (server.cleanup === false) args.push("--no-cleanup");
    return args;
  }

  if (typeof display.maxSize === "number" && display.maxSize > 0) {
    args.push("--max-size", String(display.maxSize));
  }
  if (typeof display.videoBitrate === "number" && display.videoBitrate > 0) {
    args.push("--video-bit-rate", `${display.videoBitrate}M`);
  }
  if (typeof display.frameRate === "number" && display.frameRate > 0) {
    args.push("--max-fps", String(display.frameRate));
  }
  if (typeof display.buffer === "number" && display.buffer > 0) {
    args.push("--video-buffer", String(display.buffer));
  }
  if (display.alwaysOnTop) args.push("--always-on-top");
  if (display.fullscreen) args.push("--fullscreen");
  if (display.stayAwake) args.push("--stay-awake");
  if (display.windowBorderless) args.push("--window-borderless");
  if (display.disableScreensaver) args.push("--disable-screensaver");
  if (display.turnScreenOff) args.push("-S");
  if (display.powerOffOnClose) args.push("--power-off-on-close");

  // scrcpy rejects these with a camera source: "--new-display/--display-id is
  // only available with --video-source=display". It also refuses both at once
  // ("Cannot specify both --display-id and --new-display"), so the virtual
  // display wins and the display id is dropped for that launch. Lastly
  // "--new-display is incompatible with --no-video": without a video stream the
  // virtual display is dropped too, and the display id is not used in its place.
  if (!cameraMode) {
    if (display.newDisplay) {
      if (display.enableVideo) {
        const size = normalizeNewDisplaySize(display.newDisplaySize);
        if (size === "") {
          args.push("--new-display");
        } else if (size) {
          args.push(`--new-display=${size}`);
        }
      }
    } else {
      const displayId = display.displayId?.trim();
      if (displayId) {
        args.push(`--display-id=${displayId}`);
      }
    }
  }
  const startApp = normalizeStartApp(display.startApp);
  if (startApp) {
    args.push(`--start-app=${startApp}`);
  }

  if (!display.enableVideo) args.push("--no-video");
  if (!enableAudio) args.push("--no-audio");
  pushInputAndAudio(args, display, enableAudio, options.platform ?? process.platform);

  const recording = shouldRecord(display, options.forceRecord);
  if (recording) {
    args.push("--record");
    args.push(options.resolvedRecordPath || "recording.mp4");
    const recordFormat = normalizeRecordFormat(display.recordFormat);
    if (recordFormat) {
      args.push(`--record-format=${recordFormat}`);
    }
    const recordOrientation = normalizeRecordOrientation(display.recordOrientation);
    if (recordOrientation) {
      args.push(`--record-orientation=${recordOrientation}`);
    }
    // Intentionally no --record-audio (removed in scrcpy 4.x; audio follows enableAudio).
  }
  if (display.recordTimeLimit > 0 && recording) {
    args.push("--time-limit", String(display.recordTimeLimit));
  }
  // --no-window without recording would hide the only output; only emit with --record.
  if (recording && display.noWindow) {
    args.push("--no-window");
  }

  if (cameraMode) {
    args.push("--video-source=camera");
    pushCameraSelection(args, display);
    if (display.cameraSize) {
      args.push("--camera-size", display.cameraSize);
    }
    if (display.cameraFps && display.cameraFps !== 30) {
      args.push("--camera-fps", String(display.cameraFps));
    }
  }

  const codec = normalizeVideoCodec(encoding.videoCodec);
  if (codec) {
    args.push("--video-codec", codec);
  }
  if (encoding.videoEncoder) {
    args.push("--video-encoder", encoding.videoEncoder);
  }
  if (encoding.ignoreVideoEncoderConstraints) {
    args.push("--ignore-video-encoder-constraints");
  }
  pushHwdec(args, encoding.hwdec);
  if (encoding.audioCodec && encoding.audioCodec !== "opus") {
    args.push("--audio-codec", encoding.audioCodec);
  }
  if (encoding.audioEncoder) {
    args.push("--audio-encoder", encoding.audioEncoder);
  }

  // bitrateMode is intentionally never mapped: scrcpy 5.x has no CBR/VBR CLI switch.

  const verbosity = normalizeChoice(display.verbosity, VERBOSITY_LEVELS);
  if (verbosity && verbosity !== "info") {
    args.push(`--verbosity=${verbosity}`);
  }
  if (display.printFps) {
    args.push("--print-fps");
  }
  const shortcutMod = normalizeChoice(display.shortcutMod, SHORTCUT_MODS);
  if (shortcutMod) {
    args.push(`--shortcut-mod=${shortcutMod}`);
  }

  if (server.tunnelMode === "forward") args.push("--force-adb-forward");
  if (server.cleanup === false) args.push("--no-cleanup");

  return args;
}

/** True if argv contains the obsolete --record-audio flag (should always be false for app builds). */
export function argvContainsRecordAudio(args: string[]): boolean {
  return args.some(
    (a) => a === "--record-audio" || a.startsWith("--record-audio=")
  );
}

/** True if argv selects camera video source. */
export function argvUsesCameraSource(args: string[]): boolean {
  return args.some(
    (a) =>
      a === "--video-source=camera" ||
      a === "camera" && args[args.indexOf(a) - 1] === "--video-source" ||
      a.startsWith("--video-source=camera")
  );
}

/**
 * Parse `scrcpy --list-cameras` / `--list-displays` output into ids.
 *
 * Real scrcpy 5.0.1 output puts the ids on `--camera-id=N` / `--display-id=N`
 * lines (4-space indent, descriptions after the id), so those are matched
 * first. Other layouts fall back to the first token of each data line; banner
 * and log lines are skipped so they cannot leak into the list.
 */
export function parseScrcpyListIds(
  raw: string,
  kind: "camera" | "display"
): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const idPattern = new RegExp(`--${kind}-id=([\\w:.-]+)`);

  const push = (value: string) => {
    if (seen.has(value)) return;
    seen.add(value);
    ids.push(value);
  };

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const idMatch = trimmed.match(idPattern);
    if (idMatch) {
      push(idMatch[1]);
      continue;
    }

    // Unknown layout: only a line that starts with a bare number is an id, so adb
    // noise ("adb: error: device offline", "- 0 (back)") and prose never leak in.
    const bare = trimmed.match(/^(\d+)\b/);
    if (bare) push(bare[1]);
  }

  return ids;
}
