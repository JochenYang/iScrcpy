/**
 * Unit tests for shipped buildScrcpyArgs (must import the real module).
 * Run: npx tsx electron/scrcpyArgs.test.ts
 */
import {
  buildScrcpyArgs,
  argvContainsRecordAudio,
  argvUsesCameraSource,
  parseScrcpyListIds,
  type ScrcpyDisplaySettings,
  type ScrcpyEncodingSettings,
  type ScrcpyServerSettings,
} from "./scrcpyArgs";

const baseDisplay: ScrcpyDisplaySettings = {
  maxSize: 1920,
  videoBitrate: 8,
  frameRate: 60,
  buffer: 0,
  alwaysOnTop: false,
  fullscreen: false,
  stayAwake: false,
  enableVideo: true,
  enableAudio: true,
  record: false,
  recordPath: "",
  recordTimeLimit: 0,
  camera: false,
  cameraId: "",
  cameraFacing: "",
  cameraSize: "1920x1080",
  cameraFps: 30,
  windowBorderless: false,
  disableScreensaver: false,
  recordAudio: true, // legacy setting must not produce --record-audio
};

const baseEncoding: ScrcpyEncodingSettings = {
  videoCodec: "h264",
  videoEncoder: "",
  audioCodec: "opus",
  bitrateMode: "cbr",
  ignoreVideoEncoderConstraints: false,
};

const baseServer: ScrcpyServerSettings = {
  tunnelMode: "reverse",
  cleanup: true,
};

let passed = 0;
let failed = 0;

function assert(cond: boolean, message: string) {
  if (cond) {
    passed++;
    console.log(`  PASS: ${message}`);
  } else {
    failed++;
    console.error(`  FAIL: ${message}`);
  }
}

function assertIncludes(args: string[], token: string, message: string) {
  assert(args.includes(token) || args.some((a) => a.includes(token)), message);
}

function assertNotIncludes(args: string[], token: string, message: string) {
  assert(!args.includes(token) && !args.some((a) => a === token || a.startsWith(token + "=")), message);
}

console.log("scrcpyArgs tests\n");

// 1. Screen mirror baseline
{
  const args = buildScrcpyArgs({
    deviceId: "ABC123",
    display: baseDisplay,
    encoding: baseEncoding,
    server: baseServer,
  });
  assert(args[0] === "-s" && args[1] === "ABC123", "includes serial");
  assert(!argvUsesCameraSource(args), "screen path does not force camera source");
  assert(!argvContainsRecordAudio(args), "no --record-audio on baseline");
  assertNotIncludes(args, "--record-audio", "no record-audio token");
  assertNotIncludes(args, "--video-source=camera", "no camera source on screen path");
}

// 2. recordAudio true + session/auto record must never emit --record-audio
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: true, recordAudio: true },
    encoding: baseEncoding,
    server: baseServer,
    resolvedRecordPath: "C:\\out\\rec.mp4",
  });
  assertIncludes(args, "--record", "auto-record adds --record");
  assertIncludes(args, "C:\\out\\rec.mp4", "record path present");
  assert(!argvContainsRecordAudio(args), "recordAudio setting does not emit --record-audio");
}

// 3. Session forceRecord true without mutating display.record preference concept
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: false },
    encoding: baseEncoding,
    server: baseServer,
    forceRecord: true,
    resolvedRecordPath: "/tmp/session.mp4",
  });
  assertIncludes(args, "--record", "session forceRecord records");
  assert(!argvContainsRecordAudio(args), "session record has no --record-audio");
}

// 4. forceRecord false suppresses auto-record
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: true },
    encoding: baseEncoding,
    server: baseServer,
    forceRecord: false,
    resolvedRecordPath: "/tmp/x.mp4",
  });
  assertNotIncludes(args, "--record", "forceRecord false skips record");
}

// 5. Camera via display.camera
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, camera: true, cameraId: "0", cameraSize: "1280x720", cameraFps: 60 },
    encoding: baseEncoding,
    server: baseServer,
  });
  assert(argvUsesCameraSource(args), "display.camera uses camera video source");
  assertIncludes(args, "--video-source=camera", "explicit --video-source=camera");
  assertIncludes(args, "--camera-id", "camera id");
  assertIncludes(args, "1280x720", "camera size");
}

// 6. Screen path when forceCamera false even if display.camera true
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, camera: true },
    encoding: baseEncoding,
    server: baseServer,
    forceCamera: false,
  });
  assert(!argvUsesCameraSource(args), "forceCamera false keeps screen source");
}

// 7. Independent cameraOnly
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: baseEncoding,
    server: baseServer,
    cameraOnly: true,
  });
  assert(argvUsesCameraSource(args), "cameraOnly uses camera source");
  assertNotIncludes(
    args,
    "--camera-facing",
    "cameraOnly without cameraId/facing emits no --camera-facing"
  );
  assertNotIncludes(args, "--hwdec", "cameraOnly default emits no hwdec flag");

  const cameraOnlyConfigured = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: { ...baseEncoding, hwdec: "disabled" },
    server: { tunnelMode: "forward", cleanup: true },
    cameraOnly: true,
  });
  assertIncludes(cameraOnlyConfigured, "--hwdec=disabled", "cameraOnly honours hwdec disabled");
  assertIncludes(cameraOnlyConfigured, "--force-adb-forward", "cameraOnly forward tunnel flag");
  assertNotIncludes(cameraOnlyConfigured, "--tunnel-forward", "cameraOnly never emits --tunnel-forward");
}

// 7b. Camera selection: facing values, cameraId precedence (both paths)
{
  for (const facing of ["front", "back", "external"] as const) {
    const cameraOnlyArgs = buildScrcpyArgs({
      deviceId: "dev1",
      display: { ...baseDisplay, cameraFacing: facing },
      encoding: baseEncoding,
      server: baseServer,
      cameraOnly: true,
    });
    assertIncludes(
      cameraOnlyArgs,
      `--camera-facing=${facing}`,
      `cameraOnly emits --camera-facing=${facing}`
    );

    const cameraModeArgs = buildScrcpyArgs({
      deviceId: "dev1",
      display: { ...baseDisplay, camera: true, cameraFacing: facing },
      encoding: baseEncoding,
      server: baseServer,
    });
    assertIncludes(
      cameraModeArgs,
      `--camera-facing=${facing}`,
      `camera display path emits --camera-facing=${facing}`
    );
  }

  const idWinsCameraOnly = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, cameraId: "0", cameraFacing: "front" },
    encoding: baseEncoding,
    server: baseServer,
    cameraOnly: true,
  });
  assertIncludes(idWinsCameraOnly, "--camera-id", "cameraOnly cameraId emitted");
  assertNotIncludes(
    idWinsCameraOnly,
    "--camera-facing",
    "cameraOnly cameraId suppresses --camera-facing"
  );

  const idWinsCameraMode = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, camera: true, cameraId: "1", cameraFacing: "back" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(idWinsCameraMode, "--camera-id", "camera display path cameraId emitted");
  assertNotIncludes(
    idWinsCameraMode,
    "--camera-facing",
    "camera display path cameraId suppresses --camera-facing"
  );

  // settings.json is untrusted at runtime; an unknown facing must not reach scrcpy
  const invalidFacing = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      // @ts-expect-error -- simulates a value the declared union cannot express
      cameraFacing: "selfie",
    },
    encoding: baseEncoding,
    server: baseServer,
    cameraOnly: true,
  });
  assertNotIncludes(invalidFacing, "--camera-facing", "invalid cameraFacing from settings is dropped");
}

// 8. Audio off
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, enableAudio: true },
    encoding: baseEncoding,
    server: baseServer,
    enableAudio: false,
  });
  assertIncludes(args, "--no-audio", "enableAudio override false");
}

// 8b. cameraOnly honours enableAudio (global/display setting and per-launch override)
{
  const displayOff = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, enableAudio: false },
    encoding: baseEncoding,
    server: baseServer,
    cameraOnly: true,
  });
  assertIncludes(displayOff, "--no-audio", "cameraOnly display.enableAudio false adds --no-audio");

  const overrideOff = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, enableAudio: true },
    encoding: baseEncoding,
    server: baseServer,
    enableAudio: false,
    cameraOnly: true,
  });
  assertIncludes(overrideOff, "--no-audio", "cameraOnly enableAudio override false adds --no-audio");

  const onArgs = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, enableAudio: true },
    encoding: baseEncoding,
    server: baseServer,
    enableAudio: true,
    cameraOnly: true,
  });
  assertNotIncludes(onArgs, "--no-audio", "cameraOnly enableAudio true emits no --no-audio");
}

// 9. bitrateMode must not leak into argv
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: { ...baseEncoding, bitrateMode: "cbr" },
    server: baseServer,
  });
  assert(
    !args.some((a) => /bitrate|cbr|vbr/i.test(a)),
    "bitrateMode not emitted as scrcpy flag"
  );
}

// 10. encoding extras
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: {
      videoCodec: "h265",
      videoEncoder: "c2.test.encoder",
      audioCodec: "aac",
      ignoreVideoEncoderConstraints: true,
    },
    server: { tunnelMode: "forward", cleanup: false },
  });
  assertIncludes(args, "--video-codec", "h265 codec");
  assertIncludes(args, "c2.test.encoder", "video encoder");
  assertIncludes(args, "--ignore-video-encoder-constraints", "ignore constraints");
  assertIncludes(args, "--audio-codec", "aac");
  assertIncludes(args, "--force-adb-forward", "forward tunnel");
  assertNotIncludes(args, "--tunnel-forward", "no obsolete --tunnel-forward");
  assertIncludes(args, "--no-cleanup", "no cleanup");
}

// 11. Hardware decoding (scrcpy 5.0+): default emits nothing, explicit override does
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: { ...baseEncoding, hwdec: "auto" },
    server: baseServer,
  });
  assertNotIncludes(args, "--hwdec", "hwdec auto emits no flag");

  const disabledArgs = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: { ...baseEncoding, hwdec: "disabled" },
    server: baseServer,
  });
  assertIncludes(disabledArgs, "--hwdec=disabled", "hwdec disabled emits --hwdec=disabled");

  const platformArgs = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: { ...baseEncoding, hwdec: "D3D11VA" },
    server: baseServer,
  });
  assertIncludes(platformArgs, "--hwdec=d3d11va", "hwdec value normalized to lowercase");

  const bogusArgs = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: { ...baseEncoding, hwdec: "no-such-decoder" },
    server: baseServer,
  });
  assertNotIncludes(bogusArgs, "--hwdec", "unknown hwdec value is ignored");
}

// 12. Forward tunnel must use the flag scrcpy actually accepts
{
  const args = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: baseEncoding,
    server: { tunnelMode: "forward", cleanup: true },
  });
  assertIncludes(args, "--force-adb-forward", "forward tunnel uses --force-adb-forward");
  assertNotIncludes(args, "--tunnel-forward", "obsolete --tunnel-forward is never emitted");
}

// 13. Keyboard / mouse injection modes (default sdk emits nothing)
{
  const base = buildScrcpyArgs({
    deviceId: "dev1",
    display: baseDisplay,
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(base, "--keyboard", "default keyboard mode emits no --keyboard");
  assertNotIncludes(base, "--mouse", "default mouse mode emits no --mouse");

  const modes = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, keyboardMode: "uhid", mouseMode: "aoa" },
    encoding: baseEncoding,
    server: baseServer,
    platform: "linux",
  });
  assertIncludes(modes, "--keyboard=uhid", "keyboard uhid emitted");
  assertIncludes(modes, "--mouse=aoa", "mouse aoa emitted");

  // scrcpy on Windows: "--keyboard=aoa and --mouse=aoa may only work in OTG mode"
  const aoaOnWindows = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, keyboardMode: "aoa", mouseMode: "aoa" },
    encoding: baseEncoding,
    server: baseServer,
    platform: "win32",
  });
  assertNotIncludes(aoaOnWindows, "--keyboard=aoa", "aoa keyboard dropped on Windows");
  assertNotIncludes(aoaOnWindows, "--mouse=aoa", "aoa mouse dropped on Windows");
  const uhidOnWindows = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, keyboardMode: "uhid", mouseMode: "uhid" },
    encoding: baseEncoding,
    server: baseServer,
    platform: "win32",
  });
  assertIncludes(uhidOnWindows, "--keyboard=uhid", "uhid keyboard still emitted on Windows");

  const upper = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, keyboardMode: "UHID", mouseMode: "SDK" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(upper, "--keyboard=uhid", "keyboard mode normalized to lowercase");
  assertNotIncludes(upper, "--mouse", "explicit sdk mouse stays default (no flag)");

  const invalid = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      // @ts-expect-error -- simulates a value the declared union cannot express
      keyboardMode: "disabled",
      // @ts-expect-error -- simulates a value the declared union cannot express
      mouseMode: "touch",
    },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(invalid, "--keyboard", "non-GUI keyboard mode is dropped");
  assertNotIncludes(invalid, "--mouse", "unknown mouse mode is dropped");
}

// 14. Audio source + audio-dup (dup only valid with playback)
{
  const playback = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, audioSource: "playback", audioDup: true },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(playback, "--audio-source=playback", "audio source playback emitted");
  assertIncludes(playback, "--audio-dup", "audio-dup emitted with playback");

  const mic = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, audioSource: "mic", audioDup: true },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(mic, "--audio-source=mic", "audio source mic emitted");
  assertNotIncludes(mic, "--audio-dup", "audio-dup suppressed for non-playback source");

  const output = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, audioSource: "output", audioDup: true },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(output, "--audio-source", "default output emits no --audio-source");
  assertNotIncludes(output, "--audio-dup", "audio-dup without playback emits nothing");

  const invalid = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      // @ts-expect-error -- simulates a value the declared union cannot express
      audioSource: "voice-call",
      audioDup: true,
    },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(invalid, "--audio-source", "unknown audio source is dropped");
  assertNotIncludes(invalid, "--audio-dup", "audio-dup with unknown source is dropped");

  // scrcpy: "--audio-dup not supported if audio is disabled"
  const muted = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, audioSource: "playback", audioDup: true },
    encoding: baseEncoding,
    server: baseServer,
    enableAudio: false,
  });
  assertIncludes(muted, "--no-audio", "muted session keeps --no-audio");
  assertNotIncludes(muted, "--audio-dup", "audio-dup suppressed when audio is disabled");
}

// 15. Screen power flags
{
  const on = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, turnScreenOff: true, powerOffOnClose: true },
    encoding: baseEncoding,
    server: baseServer,
  });
  assert(on.includes("-S"), "turnScreenOff emits -S");
  assertIncludes(on, "--power-off-on-close", "powerOffOnClose emitted");

  const off = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, turnScreenOff: false, powerOffOnClose: false },
    encoding: baseEncoding,
    server: baseServer,
  });
  assert(!off.includes("-S"), "turnScreenOff false emits no -S");
  assertNotIncludes(off, "--power-off-on-close", "powerOffOnClose false emits nothing");
}

// 16. Recording format / orientation (record-only flags)
{
  const defaultFormat = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: true },
    encoding: baseEncoding,
    server: baseServer,
    resolvedRecordPath: "/tmp/rec.mkv",
  });
  assertIncludes(defaultFormat, "--record-format=mkv", "missing recordFormat defaults to mkv");

  const mp4 = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: true, recordFormat: "mp4", recordOrientation: 90 },
    encoding: baseEncoding,
    server: baseServer,
    resolvedRecordPath: "/tmp/rec.mp4",
  });
  assertIncludes(mp4, "--record-format=mp4", "recordFormat mp4 emitted");
  assertIncludes(mp4, "--record-orientation=90", "recordOrientation 90 emitted");

  const noRecord = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: false, recordFormat: "mp4", recordOrientation: 180 },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(noRecord, "--record-format", "recordFormat ignored when not recording");
  assertNotIncludes(noRecord, "--record-orientation", "recordOrientation ignored when not recording");

  const zero = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: true, recordOrientation: 0 },
    encoding: baseEncoding,
    server: baseServer,
    resolvedRecordPath: "/tmp/rec.mkv",
  });
  assertNotIncludes(zero, "--record-orientation", "recordOrientation 0 emits nothing");

  const invalid = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      record: true,
      // @ts-expect-error -- simulates a value the declared union cannot express
      recordFormat: "avi",
      // @ts-expect-error -- simulates a value the declared union cannot express
      recordOrientation: 45,
    },
    encoding: baseEncoding,
    server: baseServer,
    resolvedRecordPath: "/tmp/rec.mp4",
  });
  assertNotIncludes(invalid, "--record-format", "unknown recordFormat is dropped");
  assertNotIncludes(invalid, "--record-orientation", "unknown recordOrientation is dropped");
}

// 17. Virtual display / start app / display id
{
  const bare = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, newDisplaySize: "" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assert(bare.includes("--new-display"), "empty newDisplaySize emits bare --new-display");

  const sized = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, newDisplaySize: "1920x1080/420" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(sized, "--new-display=1920x1080/420", "newDisplaySize with dpi emitted");

  const uppercase = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, newDisplaySize: " 1280X720 " },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(uppercase, "--new-display=1280x720", "newDisplaySize normalized");

  const invalidSize = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, newDisplaySize: "1920*1080" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(invalidSize, "--new-display", "invalid newDisplaySize emits no flag");

  const notEnabled = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: false, newDisplaySize: "1920x1080" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(notEnabled, "--new-display", "newDisplay false ignores newDisplaySize");

  // scrcpy: "--new-display is incompatible with --no-video" (exit 1 before connecting)
  const noVideo = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, newDisplaySize: "1920x1080", enableVideo: false },
    encoding: baseEncoding,
    server: baseServer,
  });
  assert(noVideo.includes("--no-video"), "video off still emits --no-video");
  assertNotIncludes(noVideo, "--new-display", "video off drops --new-display (scrcpy rejects the combo)");
  const noVideoWithDisplayId = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, displayId: "2", enableVideo: false },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(noVideoWithDisplayId, "--display-id", "a dropped virtual display does not fall back to the display id");

  const packageName = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, startApp: "org.mozilla.firefox" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(packageName, "--start-app=org.mozilla.firefox", "startApp package emitted");

  const prefix = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, startApp: "?firefox" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(prefix, "--start-app=?firefox", "startApp ? prefix emitted");

  const badApp = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, startApp: "com.foo;rm -rf /" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(badApp, "--start-app", "invalid startApp is dropped");

  const displayId = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, displayId: " 2 " },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(displayId, "--display-id=2", "displayId emitted and trimmed");

  const noDisplayId = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, displayId: "  " },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(noDisplayId, "--display-id", "blank displayId emits nothing");

  // scrcpy errors out on --new-display/--display-id together with a camera source.
  const cameraScreen = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      camera: true,
      newDisplay: true,
      newDisplaySize: "1920x1080",
      displayId: "2",
    },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(
    cameraScreen,
    "--new-display",
    "camera source suppresses --new-display (scrcpy rejects the combo)"
  );
  assertNotIncludes(
    cameraScreen,
    "--display-id",
    "camera source suppresses --display-id (scrcpy rejects the combo)"
  );

  // scrcpy: "Cannot specify both --display-id and --new-display"
  const bothDisplayFlags = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, newDisplay: true, displayId: "2" },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(bothDisplayFlags, "--new-display", "virtual display wins over display id");
  assertNotIncludes(
    bothDisplayFlags,
    "--display-id",
    "display id dropped when a virtual display is requested"
  );
}

// 18. --no-window only while recording
{
  const recording = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: true, noWindow: true },
    encoding: baseEncoding,
    server: baseServer,
    resolvedRecordPath: "/tmp/rec.mkv",
  });
  assertIncludes(recording, "--no-window", "noWindow emitted while recording");

  const forced = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: false, noWindow: true },
    encoding: baseEncoding,
    server: baseServer,
    forceRecord: true,
    resolvedRecordPath: "/tmp/session.mkv",
  });
  assertIncludes(forced, "--no-window", "noWindow emitted with session forceRecord");

  const idle = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, record: false, noWindow: true },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(idle, "--no-window", "noWindow suppressed when not recording");
}

// 19. Shortcut modifier / verbosity / print-fps
{
  const configured = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      shortcutMod: "lctrl",
      verbosity: "debug",
      printFps: true,
    },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertIncludes(configured, "--shortcut-mod=lctrl", "shortcutMod emitted");
  assertIncludes(configured, "--verbosity=debug", "verbosity debug emitted");
  assertIncludes(configured, "--print-fps", "printFps emitted");

  const defaults = buildScrcpyArgs({
    deviceId: "dev1",
    display: { ...baseDisplay, shortcutMod: "", verbosity: "info", printFps: false },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(defaults, "--shortcut-mod", "empty shortcutMod emits nothing");
  assertNotIncludes(defaults, "--verbosity", "default verbosity info emits nothing");
  assertNotIncludes(defaults, "--print-fps", "printFps false emits nothing");

  const invalid = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      // @ts-expect-error -- simulates a value the declared union cannot express
      shortcutMod: "ctrl",
      // @ts-expect-error -- simulates a value the declared union cannot express
      verbosity: "trace",
    },
    encoding: baseEncoding,
    server: baseServer,
  });
  assertNotIncludes(invalid, "--shortcut-mod", "unknown shortcutMod is dropped");
  assertNotIncludes(invalid, "--verbosity", "unknown verbosity is dropped");
}

// 20. cameraOnly must not emit any of the screen-only new flags
{
  const cameraOnly = buildScrcpyArgs({
    deviceId: "dev1",
    display: {
      ...baseDisplay,
      keyboardMode: "uhid",
      mouseMode: "aoa",
      audioSource: "playback",
      audioDup: true,
      turnScreenOff: true,
      powerOffOnClose: true,
      record: true,
      recordFormat: "mkv",
      recordOrientation: 90,
      newDisplay: true,
      newDisplaySize: "1920x1080",
      startApp: "org.mozilla.firefox",
      noWindow: true,
      shortcutMod: "lctrl",
      verbosity: "debug",
      printFps: true,
      displayId: "2",
    },
    encoding: baseEncoding,
    server: baseServer,
    cameraOnly: true,
  });
  for (const flag of [
    "--keyboard",
    "--mouse",
    "--audio-source",
    "--audio-dup",
    "-S",
    "--power-off-on-close",
    "--record",
    "--record-format",
    "--record-orientation",
    "--new-display",
    "--start-app",
    "--no-window",
    "--shortcut-mod",
    "--verbosity",
    "--print-fps",
    "--display-id",
  ]) {
    assertNotIncludes(cameraOnly, flag, `cameraOnly omits ${flag}`);
  }
}

// 21. Regression snapshot: settings without any new field must produce HEAD argv
{
  const args = buildScrcpyArgs({
    deviceId: "ABC123",
    display: baseDisplay,
    encoding: baseEncoding,
    server: baseServer,
  });
  const snapshot = JSON.stringify([
    "-s",
    "ABC123",
    "--max-size",
    "1920",
    "--video-bit-rate",
    "8M",
    "--max-fps",
    "60",
  ]);
  assert(
    JSON.stringify(args) === snapshot,
    `legacy settings argv unchanged (got ${JSON.stringify(args)})`
  );
}

// 22. --list-cameras / --list-displays parsing (captured from bundled scrcpy 5.0.1)
{
  const cameraOutput = [
    "scrcpy 5.0.1 <https://github.com/Genymobile/scrcpy>",
    "INFO: ADB device found:",
    "INFO:     --> (tcpip)  192.168.5.5:5555                device  PJD110",
    "D:\\codes\\iScrcpy\\app\\win\\scrcpy-server: 1 file pushed, 0 skipped. 7.3 MB/s (733930 bytes in 0.097s)",
    "[server] INFO: Device: [OnePlus] OnePlus PJD110 (Android 17)",
    "[server] INFO: List of cameras:",
    "    --camera-id=0    (back, 4096x3072, fps={10, 15, 24, 30}, zoom-range=[0.6, 10])",
    "    --camera-id=1    (front, 3280x2464, fps={10, 15, 24, 30}, zoom-range=[1, 10])",
    "    --camera-id=1    (duplicate line)",
  ].join("\n");
  assert(
    JSON.stringify(parseScrcpyListIds(cameraOutput, "camera")) === '["0","1"]',
    `camera list ids parsed from real output (got ${JSON.stringify(
      parseScrcpyListIds(cameraOutput, "camera")
    )})`
  );

  const displayOutput = [
    "scrcpy 5.0.1 <https://github.com/Genymobile/scrcpy>",
    "[server] INFO: List of displays:",
    "    --display-id=0    (1440x3168)",
  ].join("\n");
  assert(
    JSON.stringify(parseScrcpyListIds(displayOutput, "display")) === '["0"]',
    "display list ids parsed from real output"
  );

  const fallbackOutput = ["List of cameras:", "  3: front", "  4: back"].join("\n");
  assert(
    JSON.stringify(parseScrcpyListIds(fallbackOutput, "camera")) === '["3","4"]',
    "unknown output layout falls back to a leading number per line"
  );

  const noisyOutput = [
    "    --camera-id=0    (back, 4096x3072)",
    "adb: error: device offline",
    "adb: 1 file pushed, 0 files skipped.",
    "- 0 (back)",
    "Some random sentence",
  ].join("\n");
  assert(
    JSON.stringify(parseScrcpyListIds(noisyOutput, "camera")) === '["0"]',
    `adb noise and prose never become ids (got ${JSON.stringify(
      parseScrcpyListIds(noisyOutput, "camera")
    )})`
  );

  assert(
    parseScrcpyListIds("", "camera").length === 0,
    "empty output produces no ids"
  );
}

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
