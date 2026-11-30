/**
 * Unit tests for shipped buildScrcpyArgs (must import the real module).
 * Run: npx tsx electron/scrcpyArgs.test.ts
 */
import {
  buildScrcpyArgs,
  argvContainsRecordAudio,
  argvUsesCameraSource,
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

console.log(`\nResult: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
