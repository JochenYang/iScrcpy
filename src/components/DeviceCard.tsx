import React, { useEffect, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Smartphone,
  Radio,
  Camera,
  Disc,
  Folder,
  Package,
  Trash2,
  Wifi,
} from "lucide-react";
import { useDeviceStore } from "../store/deviceStore";
import { electronAPI } from "../utils/electron";
import { showToast, showSuccess, showError } from "../utils/toast";
import { Button } from "@/components/motion/button/base";
import { TextMorph } from "@/components/motion/text-morph";
import { MuteToggle } from "@/components/motion/mute-toggle";
import { StatusIcon, type StatusIconStatus } from "@/components/motion/status-icon";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_LAYOUT } from "@/lib/ease";
import { useSoundSettings } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { DeviceInfo } from "../types/electron";

interface DeviceCardProps {
  device: DeviceInfo;
  isConnected: boolean; // ADB connected
  isMirroring: boolean; // Currently mirroring
  isConnecting: boolean; // Connect request in flight
  isStopping?: boolean; // Stop request in flight (shows the completed state while it settles)
  onConnect: (deviceId: string, options?: RecordOptions) => void;
  onDisconnect: (deviceId: string) => void;
  onEnableWifi?: (deviceId: string) => void;
  onStartRecord?: (deviceId: string) => void;
  onStopRecord?: (deviceId: string) => void;
  onToggleAudio?: (deviceId: string, enabled: boolean) => void;
  onStartCamera?: (deviceId: string) => void;
  onStopCamera?: (deviceId: string) => void;
  /** `source` is the folder button itself, read again when the panel folds back. */
  onOpenFileManager?: (deviceId: string, deviceName: string, source: RefObject<HTMLButtonElement | null>) => void;
  onRemove?: (deviceId: string) => void;
}

interface RecordOptions {
  record?: boolean;
  recordAudio?: boolean;
  camera?: boolean;
}

const BADGE_CLASS = "rounded-full px-2.5 py-0.5 text-xs font-medium";

function arePropsEqual(
  prevProps: DeviceCardProps,
  nextProps: DeviceCardProps
): boolean {
  // Only re-render when device props or connection status actually changes
  // Note: recording/audio/camera active state comes from zustand inside the component.
  if (prevProps.device.id !== nextProps.device.id) return false;
  if (prevProps.device.name !== nextProps.device.name) return false;
  if (prevProps.device.type !== nextProps.device.type) return false;
  if (prevProps.device.status !== nextProps.device.status) return false;
  if (prevProps.isConnected !== nextProps.isConnected) return false;
  if (prevProps.isMirroring !== nextProps.isMirroring) return false;
  if (prevProps.isConnecting !== nextProps.isConnecting) return false;
  if (Boolean(prevProps.isStopping) !== Boolean(nextProps.isStopping)) return false;

  // Reference type check (callback functions)
  if (prevProps.onConnect !== nextProps.onConnect) return false;
  if (prevProps.onDisconnect !== nextProps.onDisconnect) return false;
  if (prevProps.onEnableWifi !== nextProps.onEnableWifi) return false;
  if (prevProps.onStartRecord !== nextProps.onStartRecord) return false;
  if (prevProps.onStopRecord !== nextProps.onStopRecord) return false;
  if (prevProps.onToggleAudio !== nextProps.onToggleAudio) return false;
  if (prevProps.onStartCamera !== nextProps.onStartCamera) return false;
  if (prevProps.onStopCamera !== nextProps.onStopCamera) return false;
  if (prevProps.onOpenFileManager !== nextProps.onOpenFileManager) return false;
  if (prevProps.onRemove !== nextProps.onRemove) return false;

  return true;
}

export default React.memo(function DeviceCard({
  device,
  isConnected,
  isMirroring,
  isConnecting,
  isStopping = false,
  onConnect,
  onDisconnect,
  onEnableWifi,
  onStartRecord,
  onStopRecord,
  onToggleAudio,
  onStartCamera,
  onStopCamera,
  onOpenFileManager,
  onRemove,
}: DeviceCardProps) {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const soundEnabled = useSoundSettings().enabled;
  const { recordingDevices, isAudioEnabled, isCameraActive: isCameraActiveFn } = useDeviceStore();
  const isRecording = recordingDevices.includes(device.id);
  const audioEnabled = isAudioEnabled(device.id);
  const isCameraActive = isCameraActiveFn(device.id);
  const folderButtonRef = useRef<HTMLButtonElement>(null);

  // Keep the completed start state on screen long enough for the success morph to play.
  // Starting scrcpy opens its own native window and hides this one; in that case wait for
  // the user to come back before morphing, otherwise the animation runs in the background
  // and is either over or jumps frames by the time it is seen.
  const wasMirroring = useRef(isMirroring);
  const [justStarted, setJustStarted] = useState(false);
  useEffect(() => {
    const started = isMirroring && !wasMirroring.current;
    wasMirroring.current = isMirroring;
    if (!started) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const begin = () => {
      if (document.visibilityState !== "visible") return;
      setJustStarted(true);
      timer = setTimeout(() => setJustStarted(false), 1200);
      document.removeEventListener("visibilitychange", begin);
      window.removeEventListener("focus", begin);
    };
    if (document.visibilityState === "visible") {
      begin();
    } else {
      document.addEventListener("visibilitychange", begin);
      window.addEventListener("focus", begin);
    }
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", begin);
      window.removeEventListener("focus", begin);
    };
  }, [isMirroring]);

  // ADB state drives the icon only; mirroring is expressed by the badge.
  const statusIconStatus: StatusIconStatus =
    device.status === "connecting"
      ? "syncing"
      : device.status === "device"
      ? "success"
      : device.status === "unauthorized"
      ? "warning"
      : "error";

  // Status logic: mirroring is session state; otherwise show the ADB state.
  const statusText = isMirroring
    ? t("devices.status.mirroring")
    : device.status === "connecting"
    ? t("devices.status.connecting")
    : device.status === "device"
    ? t("devices.status.device")
    : device.status === "unauthorized"
    ? t("devices.status.unauthorized")
    : t("devices.status.offline");

  // Five-state tone: mirroring, device, connecting, unauthorized, offline.
  const statusBadgeClass = isMirroring
    ? "bg-destructive/15 text-destructive"
    : isConnected
    ? "bg-success/15 text-success"
    : device.status === "connecting"
    ? "bg-warning/15 text-warning"
    : device.status === "unauthorized"
    ? "bg-warning/15 text-warning"
    : "bg-muted text-muted-foreground";

  const handleRecordToggle = () => {
    if (isRecording) {
      if (onStopRecord) {
        onStopRecord(device.id);
      }
    } else {
      if (onStartRecord) {
        onStartRecord(device.id);
      }
    }
  };

  const handleCameraToggle = () => {
    if (isCameraActive) {
      if (onStopCamera) {
        onStopCamera(device.id);
      }
    } else {
      if (onStartCamera) {
        onStartCamera(device.id);
      }
    }
  };

  const handleInstallApk = async () => {
    try {
      const result = await electronAPI.selectFile({
        title: t("devices.installApk.title"),
        filters: [{ name: "APK", extensions: ["apk"] }],
      });

      if (result.success && result.path) {
        const installResult = await electronAPI.installApk(
          device.id,
          result.path
        );

        if (installResult.success) {
          showSuccess(t("devices.installApk.success"));
        } else {
          showError(installResult.error || t("devices.installApk.failed"));
        }
      }
    } catch (err) {
      console.error("Failed to install APK:", err);
      showError(t("devices.installApk.failed"));
    }
  };

  // A control joining or leaving the row scales in place while the others glide to
  // make room; reduced motion keeps only the fade.
  const control = reduce
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.15, ease: EASE_OUT },
      }
    : {
        layout: true,
        initial: { opacity: 0, scale: 0.8 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.8 },
        transition: { duration: 0.15, ease: EASE_OUT, layout: SPRING_LAYOUT },
      };

  return (
    <motion.div
      // Glides to its slot when a sibling card joins or leaves the list; the exit
      // shrinks in place while the list pops it out of flow (DevicePage's AnimatePresence).
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.96, transition: { duration: 0.15, ease: EASE_OUT } }}
      transition={{ duration: 0.2, ease: EASE_OUT, layout: SPRING_LAYOUT }}
      className={cn(
        "flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors duration-200",
        isMirroring && "border-destructive/40"
      )}
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
        <Smartphone size={24} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 items-center gap-1.5">
          <StatusIcon
            size={16}
            decorative
            status={statusIconStatus}
            labels={{
              syncing: t("devices.status.connecting"),
              success: t("devices.status.device"),
              warning: t("devices.status.unauthorized"),
              error: t("devices.status.offline"),
            }}
          />
          <span className="truncate text-base font-medium">{device.name}</span>
        </div>
        <div className="truncate text-xs text-muted-foreground">{device.id}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          {/* The status label glides letter by letter; the badge colour follows in step. */}
          <span className={cn(BADGE_CLASS, "transition-colors duration-200", statusBadgeClass)}>
            <TextMorph>{statusText}</TextMorph>
          </span>
          <span className={cn(BADGE_CLASS, "bg-primary/15 text-primary")}>
            {device.type === "usb" ? "USB" : "WIFI"}
          </span>
          <AnimatePresence initial={false}>
            {isRecording && (
              <motion.span
                key="rec"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
                transition={{ duration: 0.15, ease: EASE_OUT }}
                className={cn(
                  BADGE_CLASS,
                  "inline-flex items-center gap-1 bg-destructive/15 text-destructive"
                )}
              >
                <Disc size={10} />
                REC
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* `relative` anchors controls popped out of the row by popLayout while they exit. */}
      <div className="relative flex flex-wrap items-center justify-end gap-2">
        <AnimatePresence initial={false} mode="popLayout">
          {device.type === "usb" &&
            device.status === "device" &&
            onEnableWifi && (
              <motion.div key="wifi" {...control}>
                <Tooltip content={t("devices.enableWifi")} side="top">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label={t("devices.enableWifi")}
                    onClick={() => onEnableWifi(device.id)}
                  >
                    <Wifi size={14} />
                  </Button>
                </Tooltip>
              </motion.div>
            )}

          {/* Camera button - always visible for independent camera start */}
          <motion.div key="camera" {...control}>
            <Tooltip content={t("devices.camera")} side="top">
              <Button
                variant="outline"
                size="icon"
                aria-label={t("devices.camera")}
                onClick={handleCameraToggle}
                className={
                  isCameraActive
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : undefined
                }
              >
                <Camera size={14} />
              </Button>
            </Tooltip>
          </motion.div>

          {/* File manager button - visible when connected */}
          {isConnected && onOpenFileManager && (
            <motion.div key="files" {...control}>
              <Tooltip content={t("devices.fileManager.title")} side="top">
                <Button
                  ref={folderButtonRef}
                  variant="outline"
                  size="icon"
                  aria-label={t("devices.fileManager.title")}
                  onClick={() => onOpenFileManager(device.id, device.name, folderButtonRef)}
                >
                  <Folder size={14} />
                </Button>
              </Tooltip>
            </motion.div>
          )}

          {/* Install APK button - visible when connected */}
          {isConnected && (
            <motion.div key="apk" {...control}>
              <Tooltip content={t("devices.installApk.title")} side="top">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("devices.installApk.title")}
                  onClick={handleInstallApk}
                >
                  <Package size={14} />
                </Button>
              </Tooltip>
            </motion.div>
          )}

          {/* Recording and audio buttons - only visible when actively mirroring */}
          {isMirroring && isConnected && (
            <motion.div key="record" {...control}>
              <Tooltip content={t("devices.record")} side="top">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("devices.record")}
                  onClick={handleRecordToggle}
                  className={isRecording ? "border-destructive/40 text-destructive" : undefined}
                >
                  <Radio size={14} />
                </Button>
              </Tooltip>
            </motion.div>
          )}
          {isMirroring && isConnected && (
            <motion.div key="audio" {...control}>
              <Tooltip
                content={
                  audioEnabled
                    ? t("devices.muteToggle.mute")
                    : t("devices.muteToggle.unmute")
                }
                side="top"
              >
                <MuteToggle
                  muted={!audioEnabled}
                  onMutedChange={(muted) => onToggleAudio?.(device.id, !muted)}
                  sound={soundEnabled}
                  labels={{
                    mute: audioEnabled
                      ? t("devices.muteToggle.mute")
                      : t("devices.muteToggle.unmute"),
                  }}
                />
              </Tooltip>
            </motion.div>
          )}

          {/* Primary action: one persistent Button, same TextMorph idiom as Display settings'
              save button. Swapping component types here used to cut the rebound/success short. */}
          {!isMirroring && !isStopping && onRemove && (
            <motion.div key="remove" {...control}>
              <Tooltip content={t("devices.remove")} side="top">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t("devices.remove")}
                  onClick={() => onRemove(device.id)}
                  className="hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 size={14} />
                </Button>
              </Tooltip>
            </motion.div>
          )}
          <motion.div key="action" {...control}>
            <Button
              variant={isMirroring || isStopping ? "secondary" : "primary"}
              size="sm"
              disabled={isConnecting || isStopping || justStarted}
              onClick={() => {
                if (isMirroring) {
                  onDisconnect(device.id);
                  return;
                }
                if (isConnected) {
                  onConnect(device.id);
                } else if (device.type === "usb") {
                  showToast(t("devices.toast.connectUsbDevice"));
                } else {
                  if (device.status !== "offline") {
                    showToast(t("devices.toast.wifiDisconnected"));
                  } else {
                    showToast(t("devices.toast.enableWifiFirst"));
                  }
                  onConnect(device.id);
                }
              }}
              className={cn(
                // Fixed width: TextMorph still slides the glyphs, but the flex row must not
                // reflow every sibling icon on each frame of the width spring. No disabled
                // dimming: the label morphs (started → stop) must play on a solid button.
                "w-28 shrink-0 justify-center disabled:opacity-100 disabled:cursor-default",
                isMirroring && !isStopping
                  ? "border-destructive/40 text-destructive hover:border-destructive/60 hover:bg-destructive/10"
                  : undefined
              )}
            >
              {/* No "starting…" step on purpose: one label change (start → started) reads as
                  one motion; a loading label in between made the transition look jumpy. */}
              <TextMorph>
                {isStopping
                  ? t("devices.status.stopped")
                  : justStarted
                    ? t("devices.status.started")
                    : isMirroring
                      ? t("devices.disconnect")
                      : t("devices.connect")}
              </TextMorph>
            </Button>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
},
arePropsEqual);
