import React from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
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
import { StatefulButton } from "@/components/motion/button/stateful";
import { MuteToggle } from "@/components/motion/mute-toggle";
import { StatusIcon, type StatusIconStatus } from "@/components/motion/status-icon";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT } from "@/lib/ease";
import { useSoundSettings } from "@/lib/sound";
import { cn } from "@/lib/utils";
import type { DeviceInfo } from "../types/electron";

interface DeviceCardProps {
  device: DeviceInfo;
  isConnected: boolean; // ADB connected
  isMirroring: boolean; // Currently mirroring
  isConnecting: boolean; // Connect request in flight
  onConnect: (deviceId: string, options?: RecordOptions) => void;
  onDisconnect: (deviceId: string) => void;
  onEnableWifi?: (deviceId: string) => void;
  onStartRecord?: (deviceId: string) => void;
  onStopRecord?: (deviceId: string) => void;
  onToggleAudio?: (deviceId: string, enabled: boolean) => void;
  onStartCamera?: (deviceId: string) => void;
  onStopCamera?: (deviceId: string) => void;
  onOpenFileManager?: (deviceId: string, deviceName: string) => void;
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

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      className={cn(
        "flex items-center gap-4 rounded-2xl border border-border bg-card p-4",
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
          <span className={cn(BADGE_CLASS, statusBadgeClass)}>{statusText}</span>
          <span className={cn(BADGE_CLASS, "bg-primary/15 text-primary")}>
            {device.type === "usb" ? "USB" : "WIFI"}
          </span>
          {isRecording && (
            <span
              className={cn(
                BADGE_CLASS,
                "inline-flex items-center gap-1 bg-destructive/15 text-destructive"
              )}
            >
              <Disc size={10} />
              REC
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {device.type === "usb" &&
          device.status === "device" &&
          onEnableWifi && (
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
          )}

        {/* Camera button - always visible for independent camera start */}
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

        {/* File manager button - visible when connected */}
        {isConnected && onOpenFileManager && (
          <Tooltip content={t("devices.fileManager.title")} side="top">
            <Button
              variant="outline"
              size="icon"
              aria-label={t("devices.fileManager.title")}
              onClick={() => onOpenFileManager(device.id, device.name)}
            >
              <Folder size={14} />
            </Button>
          </Tooltip>
        )}

        {/* Install APK button - visible when connected */}
        {isConnected && (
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
        )}

        {/* Recording and audio buttons - only visible when actively mirroring */}
        {isMirroring && isConnected && (
          <>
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
          </>
        )}

        {/* Connect/Disconnect button */}
        {isMirroring ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onDisconnect(device.id)}
          >
            {t("devices.disconnect")}
          </Button>
        ) : (
          <>
            {onRemove && (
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
            )}
            <StatefulButton
              size="sm"
              state={isConnecting ? "loading" : "idle"}
              loadingText={t("devices.status.starting")}
              onClick={() => {
                if (isConnected) {
                  onConnect(device.id);
                } else {
                  if (device.type === "usb") {
                    // USB device offline, need physical connection
                    showToast(t("devices.toast.connectUsbDevice"));
                  } else {
                    // WiFi device offline, check if previously connected via USB
                    const isPreviouslyConnected = device.status !== "offline";
                    if (isPreviouslyConnected) {
                      // Device was connected before, likely WiFi disconnected
                      showToast(t("devices.toast.wifiDisconnected"));
                    } else {
                      // New device, prompt to enable WiFi mode via USB
                      showToast(t("devices.toast.enableWifiFirst"));
                    }
                    onConnect(device.id);
                  }
                }
              }}
            >
              {t("devices.connect")}
            </StatefulButton>
          </>
        )}
      </div>
    </motion.div>
  );
},
arePropsEqual);
