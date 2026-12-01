import { useState, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { electronAPI } from "../utils/electron";
import { showError, showSuccess } from "../utils/toast";
import { useDeviceStore } from "../store/deviceStore";
import { Loader } from "@/components/motion/loader";
import {
  Video,
  Monitor,
  Settings2,
  VideoOff,
  Volume2,
  VolumeX,
  Layout,
  Maximize2,
  Zap,
  Clock,
  Camera,
  Radio,
  Folder,
  Disc,
  Maximize,
  Keyboard,
  Mouse,
  MonitorOff,
  Power,
} from "lucide-react";
import { Button } from "@/components/motion/button/base";
import { CopyButton } from "@/components/motion/copy-button";
import { Input } from "@/components/motion/input";
import { TextMorph } from "@/components/motion/text-morph";
import { createSelectGroup } from "@/lib/select-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/motion/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/motion/select";
import { Switch } from "@/components/motion/switch";
import { useSoundSettings } from "@/lib/sound";


interface DisplaySettings {
  maxSize: number;
  maxSizeMode: 'preset' | 'custom'; // Track whether user selected preset or custom
  customMaxSize: number;
  videoBitrate: number;
  frameRate: number;
  // Custom option values (independent from preset options)
  customVideoBitrate: number;
  customFrameRate: number;
  buffer: number; // Video buffer in milliseconds for smoother playback
  alwaysOnTop: boolean;
  fullscreen: boolean;
  stayAwake: boolean;
  enableVideo: boolean;
  enableAudio: boolean;
  record: boolean;
  recordAudio: boolean;
  recordPath: string;
  recordTimeLimit: number; // 0 = unlimited
  camera: boolean;
  cameraId: string;
  /** Empty = no --camera-facing flag (scrcpy picks the first camera). */
  cameraFacing?: "" | "front" | "back" | "external";
  cameraSize: string;
  cameraFps: number;
  windowBorderless: boolean;
  disableScreensaver: boolean;
  keyboardMode?: "sdk" | "uhid" | "aoa";
  mouseMode?: "sdk" | "uhid" | "aoa";
  audioSource?: "output" | "playback" | "mic";
  audioDup?: boolean;
  turnScreenOff?: boolean;
  powerOffOnClose?: boolean;
  recordFormat?: "mp4" | "mkv";
  recordOrientation?: 0 | 90 | 180 | 270;
  newDisplay?: boolean;
  newDisplaySize?: string;
  startApp?: string;
  noWindow?: boolean;
  shortcutMod?: "" | "lctrl" | "rctrl" | "lalt" | "ralt" | "lsuper" | "rsuper";
  verbosity?: "verbose" | "debug" | "info" | "warn" | "error";
  printFps?: boolean;
  displayId?: string;
}

interface EncodingSettings {
  videoCodec: string;
  videoEncoder?: string;
  audioCodec: string;
  audioEncoder?: string;
  bitrateMode: string;
  ignoreVideoEncoderConstraints?: boolean;
  hwdec?: string;
}

// scrcpy refuses --keyboard/--mouse=aoa on Windows (adb already owns the USB device).
const IS_WINDOWS = typeof navigator !== "undefined" && navigator.userAgent.includes("Windows");

export default function DisplayPage() {
  const { t } = useTranslation();
  const [encodingSettings, setEncodingSettings] = useState<EncodingSettings>({
    videoCodec: "h264",
    audioCodec: "opus",
    bitrateMode: "vbr",
  });
  const [settings, setSettings] = useState<DisplaySettings>({
    maxSize: 1920, // 1080p (1920 longest edge for 1080x1920 mobile resolution)
    maxSizeMode: 'preset',
    videoBitrate: 8,
    frameRate: 60,
    customMaxSize: 1920,
    customVideoBitrate: 10,
    customFrameRate: 90,
    buffer: 0, // 0 = disabled for real-time mirroring, higher values reduce stutter but increase latency
    alwaysOnTop: false,
    fullscreen: false,
    stayAwake: false,
    enableVideo: true,
    enableAudio: true,
    record: false,
    recordAudio: false,
    recordPath: "",
    recordTimeLimit: 0, // 0 = unlimited
    camera: false,
    cameraId: "",
    cameraFacing: "",
    cameraSize: "1920x1080",
    cameraFps: 30,
    windowBorderless: false,
    disableScreensaver: false,
    keyboardMode: "sdk",
    mouseMode: "sdk",
    audioSource: "output",
    audioDup: false,
    turnScreenOff: false,
    powerOffOnClose: false,
    recordFormat: "mkv",
    recordOrientation: 0,
    newDisplay: false,
    newDisplaySize: "",
    startApp: "",
    noWindow: false,
    shortcutMod: "",
    verbosity: "info",
    printFps: false,
    displayId: "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const soundEnabled = useSoundSettings().enabled;
  const [isCustomMaxSize, setIsCustomMaxSize] = useState(false);
  const [isCustomBitrate, setIsCustomBitrate] = useState(false);
  const [isCustomFps, setIsCustomFps] = useState(false);
  // Only one Select panel may be open at a time: panels sit absolutely inside
  // their field, so two open panels would paint over each other.
  const [selectGroup] = useState(createSelectGroup);
  // Device used by the "read from device" buttons (camera / display id lists).
  const [listDeviceId, setListDeviceId] = useState("");
  // Validation feedback (shake / red ring) only after the field was left, not per keystroke.
  const [touched, setTouched] = useState<{ newDisplaySize?: boolean; startApp?: boolean }>({});
  const [cameraItems, setCameraItems] = useState<string[] | null>(null);
  const [displayItems, setDisplayItems] = useState<string[] | null>(null);
  const [listingTarget, setListingTarget] = useState<"camera" | "display" | null>(null);
  const devices = useDeviceStore((s) => s.devices);
  const readyDevices = useMemo(
    () => devices.filter((device) => device.status === "device"),
    [devices]
  );
  const activeDeviceId = readyDevices.some((device) => device.id === listDeviceId)
    ? listDeviceId
    : readyDevices[0]?.id ?? "";

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const loadSettings = async () => {
    const result = await electronAPI.loadSettings();
    if (result.display) {
      const savedDisplay: Partial<DisplaySettings> = { ...result.display };
      // Ensure custom values exist
      if (savedDisplay.customMaxSize === undefined) savedDisplay.customMaxSize = 1920;
      if (savedDisplay.customVideoBitrate === undefined) savedDisplay.customVideoBitrate = 10;
      if (savedDisplay.customFrameRate === undefined) savedDisplay.customFrameRate = 90;
      if (savedDisplay.buffer === undefined) savedDisplay.buffer = 0;
      if (savedDisplay.maxSizeMode === undefined) savedDisplay.maxSizeMode = 'preset';
      setSettings((prev) => ({ ...prev, ...savedDisplay } as DisplaySettings));
      // Restore custom selection states based on whether current values are presets
      setIsCustomMaxSize(!isPresetMaxSize(savedDisplay.maxSize ?? 0));
      setIsCustomBitrate(!isPresetBitrate(savedDisplay.videoBitrate ?? 0));
      setIsCustomFps(!isPresetFps(savedDisplay.frameRate ?? 0));
    }
    if (result.encoding) {
      setEncodingSettings((prev) => ({ ...prev, ...result.encoding }));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    // verbosity / printFps belong to the server page. Tabs are kept alive, so
    // this page's copy of them is whatever was loaded at mount: leave them out
    // and let the batch merge keep the stored values.
    const displayToSave: Partial<DisplaySettings> = { ...settings };
    delete displayToSave.verbosity;
    delete displayToSave.printFps;
    // Batch save all settings in a single operation
    await electronAPI.saveSettings({
      display: displayToSave,
      encoding: encodingSettings,
    });
    showSuccess(t("display.saved"));
    setSaving(false);
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1500);
  };

  // Use useMemo to cache command preview calculation
  const commandPreview = useMemo(() => {
    const parts = ["scrcpy"];
    if (!settings.enableVideo) parts.push("--no-video");
    if (!settings.enableAudio) parts.push("--no-audio");
    const maxSize = settings.maxSize;
    const bitrate = settings.videoBitrate;
    const fps = settings.frameRate;
    if (maxSize && maxSize !== 1920) parts.push(`--max-size=${maxSize}`);
    if (bitrate) parts.push(`--video-bit-rate=${bitrate}M`);
    if (fps && fps !== 60) parts.push(`--max-fps=${fps}`);
    // Video buffer for smoother playback
    if (settings.buffer && settings.buffer > 0) parts.push(`--video-buffer=${settings.buffer}`);
    if (settings.alwaysOnTop) parts.push("--always-on-top");
    if (settings.fullscreen) parts.push("--fullscreen");
    if (settings.stayAwake) parts.push("--stay-awake");
    if (settings.windowBorderless) parts.push("--window-borderless");
    if (settings.disableScreensaver) parts.push("--disable-screensaver");
    if (settings.turnScreenOff) parts.push("-S");
    if (settings.powerOffOnClose) parts.push("--power-off-on-close");
    // scrcpy rejects these with a camera source and refuses new-display + display-id
    // together, and "--new-display is incompatible with --no-video".
    if (!settings.camera) {
      if (settings.newDisplay && settings.enableVideo) {
        const size = (settings.newDisplaySize ?? "").trim();
        if (size === "") parts.push("--new-display");
        else if (/^\d{1,5}[xX]\d{1,5}(\/\d{1,4})?$/.test(size)) {
          parts.push(`--new-display=${size.toLowerCase()}`);
        }
      } else if (settings.displayId?.trim()) {
        parts.push(`--display-id=${settings.displayId.trim()}`);
      }
    }
    if (settings.startApp && /^\??[A-Za-z0-9_.]+$/.test(settings.startApp.trim())) {
      parts.push(`--start-app=${settings.startApp.trim()}`);
    }
    if (settings.keyboardMode && settings.keyboardMode !== "sdk") {
      parts.push(`--keyboard=${settings.keyboardMode}`);
    }
    if (settings.mouseMode && settings.mouseMode !== "sdk") {
      parts.push(`--mouse=${settings.mouseMode}`);
    }
    if (settings.audioSource && settings.audioSource !== "output") {
      parts.push(`--audio-source=${settings.audioSource}`);
      if (settings.audioSource === "playback" && settings.audioDup && settings.enableAudio) {
        parts.push("--audio-dup");
      }
    }
    if (settings.record) {
      parts.push("--record");
      parts.push(settings.recordPath || "recording.mp4");
      parts.push(`--record-format=${settings.recordFormat ?? "mkv"}`);
      if (
        settings.recordOrientation === 90 ||
        settings.recordOrientation === 180 ||
        settings.recordOrientation === 270
      ) {
        parts.push(`--record-orientation=${settings.recordOrientation}`);
      }
    }
    if (settings.recordTimeLimit > 0) {
      parts.push(`--time-limit=${settings.recordTimeLimit}`);
    }
    if (settings.record && settings.noWindow) parts.push("--no-window");
    // No --record-audio: scrcpy 4.x/5.x have no such flag; audio follows the audio stream
    if (settings.camera) {
      parts.push("--video-source=camera");
      if (settings.cameraId) parts.push(`--camera-id=${settings.cameraId}`);
      parts.push(`--camera-size=${settings.cameraSize}`);
      if (settings.cameraFps !== 30) parts.push(`--camera-fps=${settings.cameraFps}`);
    }
    // Encoding options
    if (encodingSettings.videoCodec && encodingSettings.videoCodec !== "h264") {
      parts.push(`--video-codec=${encodingSettings.videoCodec}`);
    }
    if (encodingSettings.videoEncoder) {
      parts.push(`--video-encoder=${encodingSettings.videoEncoder}`);
    }
    if (encodingSettings.hwdec && encodingSettings.hwdec !== "auto") {
      parts.push(`--hwdec=${encodingSettings.hwdec}`);
    }
    if (encodingSettings.audioCodec && encodingSettings.audioCodec !== "opus") {
      parts.push(`--audio-codec=${encodingSettings.audioCodec}`);
    }
    if (encodingSettings.audioEncoder) {
      parts.push(`--audio-encoder=${encodingSettings.audioEncoder}`);
    }
    if (settings.verbosity && settings.verbosity !== "info") {
      parts.push(`--verbosity=${settings.verbosity}`);
    }
    if (settings.printFps) parts.push("--print-fps");
    if (settings.shortcutMod) parts.push(`--shortcut-mod=${settings.shortcutMod}`);
    return parts.join(" ");
  }, [settings, encodingSettings]);

  // Check if a value is a preset option (0 = original)
  // scrcpy --max-size limits the longest edge, so for mobile portrait resolutions:
  // 480p = 480x854, 720p = 720x1280, 1080p = 1080x1920, etc.
  const isPresetMaxSize = (value: number) =>
    [0, 854, 1280, 1920, 2560, 3840].includes(value);
  const isPresetBitrate = (value: number) => [1, 2, 4, 8, 16, 32].includes(value);
  const isPresetFps = (value: number) => [30, 60, 90, 120, 144].includes(value);

  const handleMaxSizeChange = (value: string) => {
    if (value === "custom") {
      setIsCustomMaxSize(true);
      // Immediately set maxSize to current custom value so it's correct even if user doesn't edit input
      setSettings({ ...settings, maxSize: settings.customMaxSize });
    } else {
      setIsCustomMaxSize(false);
      setSettings({ ...settings, maxSize: parseInt(value) });
    }
  };

  const handleCustomMaxSizeChange = (value: number) => {
    setSettings({ ...settings, maxSize: value, customMaxSize: value });
  };

  const handleVideoBitrateChange = (value: string) => {
    if (value === "custom") {
      setIsCustomBitrate(true);
      // Immediately set videoBitrate to current custom value
      setSettings({ ...settings, videoBitrate: settings.customVideoBitrate });
    } else {
      setIsCustomBitrate(false);
      setSettings({ ...settings, videoBitrate: parseInt(value) });
    }
  };

  const handleFrameRateChange = (value: string) => {
    if (value === "custom") {
      setIsCustomFps(true);
      // Immediately set frameRate to current custom value
      setSettings({ ...settings, frameRate: settings.customFrameRate });
    } else {
      setIsCustomFps(false);
      setSettings({ ...settings, frameRate: parseInt(value) });
    }
  };

  const handleCameraFacingChange = (value: string) => {
    const facing = value as "" | "front" | "back" | "external";
    setSettings({ ...settings, cameraFacing: facing });
  };

  const handleCustomBitrateChange = (value: number) => {
    setSettings({ ...settings, videoBitrate: value, customVideoBitrate: value });
  };

  const handleCustomFpsChange = (value: number) => {
    setSettings({ ...settings, frameRate: value, customFrameRate: value });
  };

  const handleSelectFolder = async () => {
    try {
      const result = await electronAPI.selectFolder(settings.recordPath);
      if (result.success && result.path) {
        setSettings({ ...settings, recordPath: result.path });
      }
    } catch (error) {
      console.error("Failed to select folder:", error);
    }
  };

  // Lists come from scrcpy --list-cameras / --list-displays; on failure the
  // manual Input stays and the user keeps whatever they typed.
  const readDeviceList = async (target: "camera" | "display") => {
    if (!activeDeviceId) return;
    setListingTarget(target);
    try {
      const result =
        target === "camera"
          ? await electronAPI.listCameras(activeDeviceId)
          : await electronAPI.listDisplays(activeDeviceId);
      if (result.success && result.items.length > 0) {
        if (target === "camera") {
          setCameraItems(result.items);
          setSettings((prev) => ({
            ...prev,
            cameraId: prev.cameraId || result.items[0],
          }));
        } else {
          setDisplayItems(result.items);
          setSettings((prev) => ({
            ...prev,
            displayId: prev.displayId || result.items[0],
          }));
        }
      } else {
        showError(t("display.readDeviceListFailed"));
      }
    } catch (error) {
      console.error("Failed to list device targets:", error);
      showError(t("display.readDeviceListFailed"));
    } finally {
      setListingTarget(null);
    }
  };

  // Keep a previously configured id selectable even if the device no longer lists it.
  const cameraChoices = useMemo(() => {
    if (!cameraItems) return null;
    return settings.cameraId && !cameraItems.includes(settings.cameraId)
      ? [settings.cameraId, ...cameraItems]
      : cameraItems;
  }, [cameraItems, settings.cameraId]);

  const displayChoices = useMemo(() => {
    if (!displayItems) return null;
    return settings.displayId && !displayItems.includes(settings.displayId)
      ? [settings.displayId, ...displayItems]
      : displayItems;
  }, [displayItems, settings.displayId]);

  // Helper functions for select values
  const getMaxSizeValue = () => {
    if (isCustomMaxSize) return "custom";
    if (isPresetMaxSize(settings.maxSize)) return String(settings.maxSize);
    return "custom";
  };

  const getBitrateValue = () => {
    if (isCustomBitrate) return "custom";
    if (isPresetBitrate(settings.videoBitrate)) return String(settings.videoBitrate);
    return "custom";
  };

  const getFpsValue = () => {
    if (isCustomFps) return "custom";
    if (isPresetFps(settings.frameRate)) return String(settings.frameRate);
    return "custom";
  };

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t("display.title")}</h1>
        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            <TextMorph>{saved ? t("display.saved") : t("display.save")}</TextMorph>
          </Button>
        </div>
      </div>

      {/* Uncontrolled on purpose: the active pane lives in the Tabs context, so switching
          re-renders only the segment control and the shown panel, not the whole page. */}
      <Tabs defaultValue="video" variant="segment" sound={soundEnabled}>
        <TabsList>
          <TabsTrigger value="video">{t("display.tabs.video")}</TabsTrigger>
          <TabsTrigger value="inputWindow">{t("display.tabs.inputWindow")}</TabsTrigger>
          <TabsTrigger value="record">{t("display.tabs.record")}</TabsTrigger>
          <TabsTrigger value="displayCamera">{t("display.tabs.displayCamera")}</TabsTrigger>
        </TabsList>

        <TabsContent value="video" className="flex flex-col gap-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Video size={18} className="text-primary" />
          {t("display.videoSection")}
        </h2>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              {settings.enableVideo ? (
                <Video size={16} className="text-muted-foreground" />
              ) : (
                <VideoOff size={16} className="text-muted-foreground" />
              )}
              {t("display.enableVideo")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.enableVideoDesc")}</span>
          </span>
          <Switch
            checked={settings.enableVideo}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, enableVideo: checked })
            }
            ariaLabel={t("display.enableVideo")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              {settings.enableAudio ? (
                <Volume2 size={16} className="text-muted-foreground" />
              ) : (
                <VolumeX size={16} className="text-muted-foreground" />
              )}
              {t("display.enableAudio")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.enableAudioDesc")}</span>
          </span>
          <Switch
            checked={settings.enableAudio}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, enableAudio: checked })
            }
            ariaLabel={t("display.enableAudio")}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Volume2 size={14} />
            {t("display.audioSource.label")}
          </label>
          <Select
            value={settings.audioSource ?? "output"}
            onValueChange={(value) =>
              setSettings({
                ...settings,
                audioSource: value as DisplaySettings["audioSource"],
              })
            }
            group={selectGroup}
            id="audioSource"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="output">{t("display.audioSource.output")}</SelectItem>
              <SelectItem value="playback">{t("display.audioSource.playback")}</SelectItem>
              <SelectItem value="mic">{t("display.audioSource.mic")}</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("display.audioSource.desc")}</p>
        </div>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("display.audioDup")}</span>
            <span className="text-xs text-muted-foreground">{t("display.audioDupDesc")}</span>
          </span>
          <Switch
            checked={Boolean(settings.audioDup)}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, audioDup: checked })
            }
            disabled={settings.audioSource !== "playback" || !settings.enableAudio}
            ariaLabel={t("display.audioDup")}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Maximize2 size={14} />
            {isCustomMaxSize ? t("display.customMaxSize") : t("display.maxSize")}
          </label>
          <Select
            value={getMaxSizeValue()}
            onValueChange={handleMaxSizeChange}
            group={selectGroup}
            id="maxSize"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">{t("display.originalResolution")}</SelectItem>
              <SelectItem value="854">480p (480×854)</SelectItem>
              <SelectItem value="1280">720p (720×1280)</SelectItem>
              <SelectItem value="1920">1080p (1080×1920)</SelectItem>
              <SelectItem value="2560">2K (1440×2560)</SelectItem>
              <SelectItem value="3840">4K (2160×3840)</SelectItem>
              <SelectItem value="custom">{`${t("display.customMaxSize")}...`}</SelectItem>
            </SelectContent>
          </Select>
          {isCustomMaxSize && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="flex-1"
                placeholder="1920"
                aria-label={t("display.customMaxSize")}
                value={String(settings.customMaxSize)}
                onChange={(value) => handleCustomMaxSizeChange(parseInt(value) || 1920)}
              />
              <span className="text-sm text-muted-foreground">px</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Zap size={14} />
            {t("display.videoBitrate")}
          </label>
          <Select
            value={getBitrateValue()}
            onValueChange={handleVideoBitrateChange}
            group={selectGroup}
            id="bitrate"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 Mbps</SelectItem>
              <SelectItem value="2">2 Mbps</SelectItem>
              <SelectItem value="4">4 Mbps</SelectItem>
              <SelectItem value="8">8 Mbps</SelectItem>
              <SelectItem value="16">16 Mbps</SelectItem>
              <SelectItem value="32">32 Mbps</SelectItem>
              <SelectItem value="custom">
                {`${t("display.videoBitrate")} (${t("common.custom")})...`}
              </SelectItem>
            </SelectContent>
          </Select>
          {isCustomBitrate && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="flex-1"
                placeholder="10"
                aria-label={t("display.videoBitrate")}
                value={String(settings.customVideoBitrate)}
                onChange={(value) => handleCustomBitrateChange(parseInt(value) || 10)}
              />
              <span className="text-sm text-muted-foreground">Mbps</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock size={14} />
            {t("display.frameRate")}
          </label>
          <Select
            value={getFpsValue()}
            onValueChange={handleFrameRateChange}
            group={selectGroup}
            id="frameRate"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 fps</SelectItem>
              <SelectItem value="60">60 fps</SelectItem>
              <SelectItem value="90">90 fps</SelectItem>
              <SelectItem value="120">120 fps</SelectItem>
              <SelectItem value="144">144 fps</SelectItem>
              <SelectItem value="custom">
                {`${t("display.frameRate")} (${t("common.custom")})...`}
              </SelectItem>
            </SelectContent>
          </Select>
          {isCustomFps && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="flex-1"
                placeholder="90"
                aria-label={t("display.frameRate")}
                value={String(settings.customFrameRate)}
                onChange={(value) => handleCustomFpsChange(parseInt(value) || 90)}
              />
              <span className="text-sm text-muted-foreground">fps</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock size={14} />
            <span>{t("display.buffer")}</span>
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              className="flex-1"
              min="0"
              max="500"
              placeholder="0"
              aria-label={t("display.buffer")}
              value={settings.buffer ? String(settings.buffer) : ""}
              onChange={(value) =>
                setSettings({ ...settings, buffer: parseInt(value) || 0 })
              }
            />
            <span className="text-sm text-muted-foreground">ms</span>
          </div>
          <p className="text-xs text-muted-foreground">{t("display.bufferDesc")}</p>
        </div>
      </section>

        </TabsContent>

        <TabsContent value="inputWindow" className="flex flex-col gap-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Keyboard size={18} className="text-primary" />
          {t("display.inputSection")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Keyboard size={14} />
            {t("display.keyboardMode.label")}
          </label>
          <Select
            value={settings.keyboardMode ?? "sdk"}
            onValueChange={(value) =>
              setSettings({
                ...settings,
                keyboardMode: value as DisplaySettings["keyboardMode"],
              })
            }
            group={selectGroup}
            id="keyboardMode"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sdk">{t("display.keyboardMode.sdk")}</SelectItem>
              <SelectItem value="uhid">{t("display.keyboardMode.uhid")}</SelectItem>
              <SelectItem value="aoa" disabled={IS_WINDOWS}>
                {t("display.keyboardMode.aoa")}
              </SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("display.keyboardMode.desc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mouse size={14} />
            {t("display.mouseMode.label")}
          </label>
          <Select
            value={settings.mouseMode ?? "sdk"}
            onValueChange={(value) =>
              setSettings({
                ...settings,
                mouseMode: value as DisplaySettings["mouseMode"],
              })
            }
            group={selectGroup}
            id="mouseMode"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sdk">{t("display.mouseMode.sdk")}</SelectItem>
              <SelectItem value="uhid">{t("display.mouseMode.uhid")}</SelectItem>
              <SelectItem value="aoa" disabled={IS_WINDOWS}>
                {t("display.mouseMode.aoa")}
              </SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("display.mouseMode.desc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Settings2 size={14} />
            {t("display.shortcutMod.label")}
          </label>
          <Select
            value={settings.shortcutMod ?? ""}
            onValueChange={(value) =>
              setSettings({
                ...settings,
                shortcutMod: value as DisplaySettings["shortcutMod"],
              })
            }
            group={selectGroup}
            id="shortcutMod"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{t("display.shortcutMod.none")}</SelectItem>
              <SelectItem value="lctrl">{t("display.shortcutMod.lctrl")}</SelectItem>
              <SelectItem value="rctrl">{t("display.shortcutMod.rctrl")}</SelectItem>
              <SelectItem value="lalt">{t("display.shortcutMod.lalt")}</SelectItem>
              <SelectItem value="ralt">{t("display.shortcutMod.ralt")}</SelectItem>
              <SelectItem value="lsuper">{t("display.shortcutMod.lsuper")}</SelectItem>
              <SelectItem value="rsuper">{t("display.shortcutMod.rsuper")}</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("display.shortcutMod.desc")}</p>
        </div>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Monitor size={18} className="text-primary" />
          {t("display.windowBehavior")}
        </h2>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Layout size={16} className="text-muted-foreground" />
              {t("display.alwaysOnTop")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.alwaysOnTopDesc")}</span>
          </span>
          <Switch
            checked={settings.alwaysOnTop}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, alwaysOnTop: checked })
            }
            ariaLabel={t("display.alwaysOnTop")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Maximize2 size={16} className="text-muted-foreground" />
              {t("display.fullscreen")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.fullscreenDesc")}</span>
          </span>
          <Switch
            checked={settings.fullscreen}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, fullscreen: checked })
            }
            ariaLabel={t("display.fullscreen")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Clock size={16} className="text-muted-foreground" />
              {t("display.stayAwake")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.stayAwakeDesc")}</span>
          </span>
          <Switch
            checked={settings.stayAwake}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, stayAwake: checked })
            }
            ariaLabel={t("display.stayAwake")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <MonitorOff size={16} className="text-muted-foreground" />
              {t("display.turnScreenOff")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.turnScreenOffDesc")}</span>
          </span>
          <Switch
            checked={Boolean(settings.turnScreenOff)}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, turnScreenOff: checked })
            }
            ariaLabel={t("display.turnScreenOff")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Power size={16} className="text-muted-foreground" />
              {t("display.powerOffOnClose")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.powerOffOnCloseDesc")}</span>
          </span>
          <Switch
            checked={Boolean(settings.powerOffOnClose)}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, powerOffOnClose: checked })
            }
            ariaLabel={t("display.powerOffOnClose")}
          />
        </label>
      </section>

        </TabsContent>

        <TabsContent value="record" className="flex flex-col gap-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Radio size={18} className="text-primary" />
          {t("display.recordTitle")}
        </h2>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Radio size={16} className="text-muted-foreground" />
              {t("display.record")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.recordDesc")}</span>
          </span>
          <Switch
            checked={settings.record}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, record: checked })
            }
            ariaLabel={t("display.record")}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Disc size={14} />
            {t("display.recordFormat.label")}
          </label>
          <Select
            value={settings.recordFormat ?? "mkv"}
            onValueChange={(value) =>
              setSettings({
                ...settings,
                recordFormat: value as DisplaySettings["recordFormat"],
              })
            }
            group={selectGroup}
            id="recordFormat"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mkv">{t("display.recordFormat.mkv")}</SelectItem>
              <SelectItem value="mp4">{t("display.recordFormat.mp4")}</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("display.recordFormat.desc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Maximize2 size={14} />
            {t("display.recordOrientation.label")}
          </label>
          <Select
            value={String(settings.recordOrientation ?? 0)}
            onValueChange={(value) =>
              setSettings({
                ...settings,
                recordOrientation: Number(value) as DisplaySettings["recordOrientation"],
              })
            }
            group={selectGroup}
            id="recordOrientation"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">{t("display.recordOrientation.0")}</SelectItem>
              <SelectItem value="90">{t("display.recordOrientation.90")}</SelectItem>
              <SelectItem value="180">{t("display.recordOrientation.180")}</SelectItem>
              <SelectItem value="270">{t("display.recordOrientation.270")}</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("display.recordOrientation.desc")}</p>
        </div>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("display.noWindow")}</span>
            <span className="text-xs text-muted-foreground">{t("display.noWindowDesc")}</span>
          </span>
          <Switch
            checked={Boolean(settings.noWindow)}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, noWindow: checked })
            }
            ariaLabel={t("display.noWindow")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Volume2 size={16} className="text-muted-foreground" />
              {t("display.recordAudio")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.recordAudioDesc")}</span>
          </span>
          <Switch
            checked={settings.recordAudio}
            onCheckedChange={(checked) => {
              // scrcpy 4.x has no --record-audio; keep audio stream on when user wants audio in recording
              setSettings({
                ...settings,
                recordAudio: checked,
                enableAudio: checked ? true : settings.enableAudio,
              });
            }}
            ariaLabel={t("display.recordAudio")}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Folder size={14} />
            {t("display.recordPath")}
          </label>
          <div className="flex items-center gap-2">
            <Input
              className="flex-1"
              placeholder={t("display.recordPathPlaceholder")}
              aria-label={t("display.recordPath")}
              value={settings.recordPath}
              onChange={(value) => setSettings({ ...settings, recordPath: value })}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectFolder}
              aria-label={t("display.browse")}
            >
              <Folder size={14} />
              {t("display.browse")}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock size={14} />
            {t("display.recordTimeLimit")}
          </label>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              className="flex-1"
              min="0"
              max="86400"
              placeholder={t("display.recordTimeLimitPlaceholder")}
              aria-label={t("display.recordTimeLimit")}
              value={settings.recordTimeLimit ? String(settings.recordTimeLimit) : ""}
              onChange={(value) =>
                setSettings({ ...settings, recordTimeLimit: parseInt(value) || 0 })
              }
            />
            <span className="text-sm text-muted-foreground">{t("display.seconds")}</span>
          </div>
        </div>
      </section>

        </TabsContent>

        <TabsContent value="displayCamera" className="flex flex-col gap-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Monitor size={18} className="text-primary" />
          {t("display.virtualDisplayTitle")}
        </h2>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("display.newDisplay.label")}</span>
            <span className="text-xs text-muted-foreground">{t("display.newDisplay.desc")}</span>
            {!settings.enableVideo ? (
              <span className="text-xs text-warning">{t("display.newDisplay.needsVideo")}</span>
            ) : null}
          </span>
          <Switch
            checked={Boolean(settings.newDisplay)}
            disabled={!settings.enableVideo}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, newDisplay: checked })
            }
            ariaLabel={t("display.newDisplay.label")}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Monitor size={14} />
            {t("display.newDisplay.size")}
          </label>
          <Input
            placeholder="1920x1080/420"
            aria-label={t("display.newDisplay.size")}
            value={settings.newDisplaySize ?? ""}
            disabled={!settings.newDisplay}
            // Shake only once the field was left: shaking on every keystroke that passes
            // through an invalid value makes the caret jitter while typing.
            error={
              touched.newDisplaySize &&
              Boolean(settings.newDisplay) &&
              Boolean((settings.newDisplaySize ?? "").trim()) &&
              !/^\d{1,5}[xX]\d{1,5}(\/\d{1,4})?$/.test(
                (settings.newDisplaySize ?? "").trim()
              )
            }
            onBlur={() => setTouched((prev) => ({ ...prev, newDisplaySize: true }))}
            onChange={(value) => setSettings({ ...settings, newDisplaySize: value })}
          />
          <p className="text-xs text-muted-foreground">{t("display.newDisplay.sizeDesc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Layout size={14} />
            {t("display.newDisplay.startApp")}
          </label>
          <Input
            placeholder="org.mozilla.firefox"
            aria-label={t("display.newDisplay.startApp")}
            value={settings.startApp ?? ""}
            error={
              touched.startApp &&
              Boolean((settings.startApp ?? "").trim()) &&
              !/^\??[A-Za-z0-9_.]+$/.test((settings.startApp ?? "").trim())
            }
            onBlur={() => setTouched((prev) => ({ ...prev, startApp: true }))}
            onChange={(value) => setSettings({ ...settings, startApp: value })}
          />
          <p className="text-xs text-muted-foreground">{t("display.newDisplay.startAppDesc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Monitor size={14} />
            {t("display.displayId")}
          </label>
          <div className="flex items-center gap-2">
            {displayChoices ? (
              <Select
                value={settings.displayId ?? ""}
                onValueChange={(value) =>
                  setSettings({ ...settings, displayId: value })
                }
                group={selectGroup}
                id="displayId"
                disabled={Boolean(settings.newDisplay)}
                className="flex-1"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {displayChoices.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                className="flex-1"
                placeholder="0"
                aria-label={t("display.displayId")}
                value={settings.displayId ?? ""}
                disabled={Boolean(settings.newDisplay)}
                onChange={(value) => setSettings({ ...settings, displayId: value })}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={
                !activeDeviceId ||
                listingTarget === "display" ||
                Boolean(settings.newDisplay)
              }
              onClick={() => readDeviceList("display")}
            >
              {listingTarget === "display" ? (
                <Loader size={14} />
              ) : (
                <Monitor size={14} />
              )}
              {t("display.readFromDevice")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t("display.displayIdDesc")}</p>
        </div>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Maximize size={18} className="text-primary" />
          {t("display.windowTitle")}
        </h2>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Layout size={16} className="text-muted-foreground" />
              {t("display.windowBorderless")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.windowBorderlessDesc")}</span>
          </span>
          <Switch
            checked={settings.windowBorderless}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, windowBorderless: checked })
            }
            ariaLabel={t("display.windowBorderless")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Disc size={16} className="text-muted-foreground" />
              {t("display.disableScreensaver")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.disableScreensaverDesc")}</span>
          </span>
          <Switch
            checked={settings.disableScreensaver}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, disableScreensaver: checked })
            }
            ariaLabel={t("display.disableScreensaver")}
          />
        </label>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Camera size={18} className="text-primary" />
          {t("display.cameraTitle")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Camera size={14} />
            {t("display.targetDevice")}
          </label>
          {readyDevices.length > 0 ? (
            <Select
              value={activeDeviceId}
              onValueChange={setListDeviceId}
              group={selectGroup}
              id="targetDevice"
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {readyDevices.map((device) => (
                  <SelectItem key={device.id} value={device.id}>
                    {device.name} ({device.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-xs text-muted-foreground">{t("display.noConnectedDevice")}</p>
          )}
        </div>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2 text-sm font-medium">
              <Camera size={16} className="text-muted-foreground" />
              {t("display.camera")}
            </span>
            <span className="text-xs text-muted-foreground">{t("display.cameraDesc")}</span>
          </span>
          <Switch
            checked={settings.camera}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, camera: checked })
            }
            ariaLabel={t("display.camera")}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Camera size={14} />
            {t("display.cameraId")}
          </label>
          <div className="flex items-center gap-2">
            {cameraChoices ? (
              <Select
                value={settings.cameraId}
                onValueChange={(value) =>
                  setSettings({ ...settings, cameraId: value })
                }
                group={selectGroup}
                id="cameraId"
                className="flex-1"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {cameraChoices.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                className="flex-1"
                placeholder="0"
                aria-label={t("display.cameraId")}
                value={settings.cameraId}
                onChange={(value) => setSettings({ ...settings, cameraId: value })}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={!activeDeviceId || listingTarget === "camera"}
              onClick={() => readDeviceList("camera")}
            >
              {listingTarget === "camera" ? (
                <Loader size={14} />
              ) : (
                <Camera size={14} />
              )}
              {t("display.readFromDevice")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{t("display.cameraIdDesc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("display.cameraSize")}</label>
          <Select
            value={settings.cameraSize}
            onValueChange={(value) =>
              setSettings({ ...settings, cameraSize: value })
            }
            group={selectGroup}
            id="cameraSize"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="640x480">640x480 (VGA)</SelectItem>
              <SelectItem value="1280x720">1280x720 (720p)</SelectItem>
              <SelectItem value="1920x1080">1920x1080 (1080p)</SelectItem>
              <SelectItem value="2560x1440">2560x1440 (2K)</SelectItem>
              <SelectItem value="3840x2160">3840x2160 (4K)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Camera size={14} />
            {t("display.cameraFacing")}
          </label>
          <Select
            value={settings.cameraFacing ?? ""}
            onValueChange={handleCameraFacingChange}
            group={selectGroup}
            id="cameraFacing"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{t("display.cameraFacingAuto")}</SelectItem>
              <SelectItem value="front">{t("display.cameraFacingFront")}</SelectItem>
              <SelectItem value="back">{t("display.cameraFacingBack")}</SelectItem>
              <SelectItem value="external">
                {t("display.cameraFacingExternal")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock size={14} />
            {t("display.cameraFps")}
          </label>
          <Select
            value={String(settings.cameraFps)}
            onValueChange={(value) =>
              setSettings({ ...settings, cameraFps: parseInt(value) })
            }
            group={selectGroup}
            id="cameraFps"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="15">15 fps</SelectItem>
              <SelectItem value="24">24 fps</SelectItem>
              <SelectItem value="30">30 fps</SelectItem>
              <SelectItem value="60">60 fps</SelectItem>
              <SelectItem value="90">90 fps</SelectItem>
              <SelectItem value="120">120 fps</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

        </TabsContent>
      </Tabs>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 text-base font-medium">
            <Settings2 size={18} className="text-primary" />
            {t("display.commandPreview")}
          </h2>
          <CopyButton
            value={commandPreview}
            showLabel
            sound={soundEnabled}
            labels={{ copy: t("display.copy"), copied: t("display.copied") }}
          />
        </div>
        <code className="block overflow-x-auto rounded-xl bg-muted px-4 py-3 font-mono text-xs text-muted-foreground">
          {commandPreview}
        </code>
      </section>
    </div>
  );
}
