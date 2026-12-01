import { useState, useEffect, useCallback, useRef } from "react";
import { useTranslation } from "react-i18next";
import { electronAPI } from "../utils/electron";
import { showSuccess, showToast } from "../utils/toast";
import { Film, Music, Info } from "lucide-react";
import { Button } from "@/components/motion/button/base";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/motion/select";
import { Switch } from "@/components/motion/switch";
import { Loader } from "@/components/motion/loader";
import { TextMorph } from "@/components/motion/text-morph";
import { Tooltip } from "@/components/motion/tooltip";
import { createSelectGroup } from "@/lib/select-group";

interface EncodingSettings {
  videoCodec: string;
  videoEncoder: string;
  audioCodec: string;
  bitrateMode: string;
  ignoreVideoEncoderConstraints: boolean;
  hwdec: string;
}

export default function EncodingPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<EncodingSettings>({
    videoCodec: "h264",
    videoEncoder: "",
    audioCodec: "opus",
    bitrateMode: "vbr",
    ignoreVideoEncoderConstraints: false,
    hwdec: "auto",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [deviceOptions, setDeviceOptions] = useState<
    Array<{
      label: string;
      value: string;
      isHardware: boolean;
      isRecommended: boolean;
    }>
  >([]);
  const [loadingEncoders, setLoadingEncoders] = useState(false);
  const [currentDeviceId, setCurrentDeviceId] = useState<string | null>(null);
  // Mirrors currentDeviceId for the device-change listener, whose effect has no deps.
  const currentDeviceIdRef = useRef<string | null>(null);
  currentDeviceIdRef.current = currentDeviceId;
  // Only one Select panel may be open at a time: panels sit absolutely inside
  // their field, so two open panels would paint over each other. The group
  // tracks the open id outside React so an open does not re-render the page.
  const [selectGroup] = useState(createSelectGroup);

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  // React to tracker device changes; unsubscribe precisely so the App-level
  // listener in useDeviceEvents is left intact (removeDeviceChangeListener wipes all).
  useEffect(() => {
    const unsubscribe = electronAPI.onDeviceChange((_event, data) => {
      if (data.type === "remove") {
        // Selected device gone: drop it so encoder lookups don't target a stale serial.
        if (currentDeviceIdRef.current === data.device.id) {
          setCurrentDeviceId(null);
          setDeviceOptions([]);
        }
        return;
      }
      if (
        (data.type === "add" || data.type === "change") &&
        data.device.status === "device"
      ) {
        // Adopt the first ready device when nothing is selected yet.
        setCurrentDeviceId((current) => current ?? data.device.id);
      }
    });
    return unsubscribe;
  }, []);

  // Initial device check
  useEffect(() => {
    const checkDevice = async () => {
      const devicesResult = await electronAPI.adbDevices();
      const devices = devicesResult.devices || [];
      const connectedDevice = devices.find((d) => d.status === "device");

      if (connectedDevice) {
        setCurrentDeviceId(connectedDevice.id);
      }
    };

    checkDevice();
  }, []);

  const loadSettings = async () => {
    const result = await electronAPI.loadSettings();
    if (result.encoding) {
      const encoding = result.encoding as EncodingSettings;
      let videoCodec = encoding.videoCodec || "h264";
      let videoEncoder = encoding.videoEncoder || "";

      // If encoder is saved, parse the codec from it (format: "codec & encoder")
      if (videoEncoder && videoEncoder.includes(" & ")) {
        const [codec, encoder] = videoEncoder.split(" & ");
        videoCodec = codec;
        videoEncoder = encoder;
      }

      setSettings({
        videoCodec,
        videoEncoder,
        audioCodec: encoding.audioCodec || "opus",
        bitrateMode: encoding.bitrateMode || "vbr",
        ignoreVideoEncoderConstraints: encoding.ignoreVideoEncoderConstraints ?? false,
        hwdec: encoding.hwdec || "auto",
      });
    }
  };

  // Get encoders when user clicks on the select dropdown
  const handleEncoderDropdownClick = useCallback(async () => {
    let targetDeviceId = currentDeviceId;

    // Retry finding a device if we don't have one yet
    if (!targetDeviceId) {
      try {
        const devicesResult = await electronAPI.adbDevices();
        const devices = devicesResult.devices || [];
        const connectedDevice = devices.find((d) => d.status === "device");
        if (connectedDevice) {
          targetDeviceId = connectedDevice.id;
          setCurrentDeviceId(targetDeviceId);
        }
      } catch (e) {
        console.error("Failed to fetch devices for encoders:", e);
      }
    }

    if (!targetDeviceId || loadingEncoders || deviceOptions.length > 0) {
      // Still no device, or already loaded
      if (!targetDeviceId && !loadingEncoders && deviceOptions.length === 0) {
        showToast(t("encoding.noDeviceConnected"));
      }
      return;
    }

    setLoadingEncoders(true);
    try {
      const encoderResult = await electronAPI.getEncoders(
        targetDeviceId,
        settings.videoCodec
      );

      if (encoderResult.success && encoderResult.encoders) {
        const videoEncoders = encoderResult.encoders.filter(
          (e) => e.type === "video" && e.codec === settings.videoCodec
        );

        // Format: "codec & encoder" like escrcpy
        const options = videoEncoders.map((encoder) => {
          const value = `${encoder.codec} & ${encoder.name}`;
          return {
            label: value,
            value,
            isHardware: encoder.isHardware,
            isRecommended: encoder.isRecommended,
          };
        });

        setDeviceOptions(options);

        if (options.length > 0) {
          showToast(t("encoding.encodersLoaded", { count: options.length }));
        }
      }
    } catch (error) {
      // Silently fail
      console.error("Failed to load encoders:", error);
    }
    setLoadingEncoders(false);
  }, [
    currentDeviceId,
    settings.videoCodec,
    loadingEncoders,
    deviceOptions.length,
    t,
  ]);

  // Get the display value for encoder select
  const getEncoderDisplayValue = () => {
    if (!settings.videoEncoder) {
      return "";
    }
    // Combine current codec with saved encoder
    return `${settings.videoCodec} & ${settings.videoEncoder}`;
  };

  // When video codec changes, clear cached options
  const handleCodecChange = (newCodec: string) => {
    setSettings((prev) => ({
      ...prev,
      videoCodec: newCodec,
      videoEncoder: "",
    }));
    setDeviceOptions([]);
  };

  // Handle encoder selection - parse "codec & encoder" format
  const handleEncoderChange = (value: string) => {
    if (!value) {
      setSettings((prev) => ({ ...prev, videoEncoder: "" }));
      return;
    }

    const [codec, encoder] = value.split(" & ");
    setSettings((prev) => ({
      ...prev,
      videoCodec: codec,
      videoEncoder: encoder,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    await electronAPI.saveSettings("encoding", settings);
    showSuccess(t("encoding.saved"));
    setSaving(false);
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t("encoding.title")}</h1>
        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            <TextMorph>{saved ? t("encoding.saved") : t("encoding.save")}</TextMorph>
          </Button>
        </div>
      </div>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Film size={18} className="text-primary" />
          {t("encoding.videoCodec")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("encoding.videoCodec")}</label>
          <Select
            value={settings.videoCodec}
            onValueChange={handleCodecChange}
            group={selectGroup}
            id="videoCodec"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="h264">H.264 (AVC)</SelectItem>
              <SelectItem value="h265">H.265 (HEVC)</SelectItem>
              <SelectItem value="av1">AV1</SelectItem>
              <SelectItem value="vp8">VP8</SelectItem>
              <SelectItem value="vp9">VP9</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Video Encoder Selection - opening the list loads encoders from the device */}
        <div className="flex flex-col gap-2">
          {/* Fixed-height label row: the inline loader must not insert a row and push the
              field (and the opening panel) down. */}
          <div className="flex h-5 items-center justify-between gap-2">
            <label className="text-sm text-muted-foreground">{t("encoding.videoEncoder")}</label>
            {loadingEncoders && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader size={14} label={t("encoding.loading")} />
                {t("encoding.loading")}
              </span>
            )}
          </div>

          <Select
            value={getEncoderDisplayValue()}
            onValueChange={handleEncoderChange}
            group={selectGroup}
            id="videoEncoder"
            onOpenChange={(open) => {
              if (open) handleEncoderDropdownClick();
            }}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={
                  loadingEncoders
                    ? t("encoding.loading")
                    : t("encoding.defaultEncoder")
                }
              />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{t("encoding.defaultEncoder")}</SelectItem>
              {/* Keep the saved encoder visible before its device list is loaded */}
              {settings.videoEncoder &&
                !deviceOptions.some(
                  (o) => o.value === getEncoderDisplayValue()
                ) && (
                  <SelectItem value={getEncoderDisplayValue()}>
                    {getEncoderDisplayValue()}
                  </SelectItem>
                )}
              {deviceOptions.map((option, index) => (
                <SelectItem key={index} value={option.value}>
                  {option.value}
                  {option.isRecommended && " ★"}
                  {option.isHardware && !option.isRecommended && " (hw)"}
                  {!option.isHardware && !option.isRecommended && " (sw)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!currentDeviceId && !loadingEncoders && (
            <p className="text-xs text-muted-foreground">
              {t("encoding.noDeviceConnected")} — {t("encoding.clickToRetry")}
            </p>
          )}

          {settings.videoEncoder && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Info size={14} />
              <span>
                {t("encoding.usingEncoder")}: {settings.videoEncoder}
              </span>
            </p>
          )}

          <p className="text-xs text-muted-foreground">{t("encoding.videoEncoderDesc")}</p>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("encoding.bitrateMode")}</label>
          <Tooltip content={t("encoding.bitrateModeUnsupported")} side="top">
            <div>
              <Select value={settings.bitrateMode} disabled>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vbr">{t("encoding.vbr")}</SelectItem>
                  <SelectItem value="cbr">{t("encoding.cbr")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Tooltip>
          <p className="text-xs text-muted-foreground">{t("encoding.bitrateModeUnsupported")}</p>
        </div>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("encoding.ignoreVideoEncoderConstraints")}</span>
            <span className="text-xs text-muted-foreground">
              {t("encoding.ignoreVideoEncoderConstraintsDesc")}
            </span>
          </span>
          <Switch
            checked={settings.ignoreVideoEncoderConstraints}
            onCheckedChange={(checked) =>
              setSettings({
                ...settings,
                ignoreVideoEncoderConstraints: checked,
              })
            }
            ariaLabel={t("encoding.ignoreVideoEncoderConstraints")}
          />
        </label>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("encoding.hwdec")}</span>
            <span className="text-xs text-muted-foreground">{t("encoding.hwdecDesc")}</span>
          </span>
          <Switch
            checked={settings.hwdec !== "disabled"}
            onCheckedChange={(checked) =>
              setSettings({
                ...settings,
                hwdec: checked ? "auto" : "disabled",
              })
            }
            ariaLabel={t("encoding.hwdec")}
          />
        </label>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Music size={18} className="text-primary" />
          {t("encoding.audioCodec")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("encoding.audioCodec")}</label>
          <Select
            value={settings.audioCodec}
            onValueChange={(value) =>
              setSettings({ ...settings, audioCodec: value })
            }
            group={selectGroup}
            id="audioCodec"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="opus">Opus</SelectItem>
              <SelectItem value="aac">AAC</SelectItem>
              <SelectItem value="raw">RAW</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>
    </div>
  );
}
