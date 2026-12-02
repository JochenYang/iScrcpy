import { useEffect, useState, useCallback, useMemo, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus, Smartphone, Usb, Wifi } from "lucide-react";
import { electronAPI } from "../utils/electron";
import { showToast } from "../utils/toast";
import DeviceCard from "../components/DeviceCard";
import FileManager from "../components/FileManager";
import { useDeviceStore } from "../store/deviceStore";
import { loadDevices } from "../hooks/useDeviceEvents";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { Loader } from "@/components/motion/loader";
import { RefreshButton } from "@/components/motion/refresh-button";
import { EASE_DRAWER, EASE_OUT } from "@/lib/ease";
import { PresenceGate } from "@/lib/presence-gate";
import { useSoundSettings } from "@/lib/sound";

// The add-device row: its box travels on the drawer curve; content that exists on one
// side only fades out early on the way out and fades in once the box is mostly there.
const ROW_LAYOUT = { duration: 0.3, ease: EASE_DRAWER } as const;
const ROW_CONTENT_IN = { duration: 0.15, delay: 0.15, ease: EASE_OUT } as const;
const ROW_CONTENT_OUT = { duration: 0.1, ease: EASE_OUT } as const;
const ROW_FADE = { duration: 0.15, ease: EASE_OUT } as const;

export default function DevicePage() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const soundEnabled = useSoundSettings().enabled;
  const {
    devices,
    knownDevices,
    mirroringDevices,
    connectingDevices,
    addMirroringDevice,
    removeMirroringDevice,
    addRecordingDevice,
    removeRecordingDevice,
    setAudioEnabled,
    addCameraDevice,
    removeCameraDevice,
  } = useDeviceStore();
  const [wifiIp, setWifiIp] = useState("");
  const [showWifiInput, setShowWifiInput] = useState(false);
  const addWifiRef = useRef<HTMLButtonElement>(null);
  // Folding the input row back removes the control that held focus (Cancel, or the
  // field after a successful connect): hand it to the add button, which is mounted in
  // the same commit.
  const wifiRowWasOpen = useRef(false);
  useEffect(() => {
    const wasOpen = wifiRowWasOpen.current;
    wifiRowWasOpen.current = showWifiInput;
    if (wasOpen && !showWifiInput) addWifiRef.current?.focus({ preventScroll: true });
  }, [showWifiInput]);
  const [fileManagerDevice, setFileManagerDevice] = useState<{
    id: string;
    name: string;
    /** The folder button the panel grows out of, read again when it folds back. */
    source: RefObject<HTMLElement | null>;
  } | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [stoppingDevices, setStoppingDevices] = useState<ReadonlySet<string>>(() => new Set());

  const connectDevice = useCallback(async (deviceId: string, _options?: { record?: boolean; recordAudio?: boolean; camera?: boolean }) => {
    const {
      connectingDevices: connecting,
      addConnectingDevice,
      removeConnectingDevice,
    } = useDeviceStore.getState();
    if (connecting.includes(deviceId)) return;

    addConnectingDevice(deviceId);
    try {
      // Read from the store, not the render closure: a `devices` dependency would make
      // this callback a new reference on every poll and re-render every card with it.
      const device = useDeviceStore.getState().devices.find((d) => d.id === deviceId);
      const result = await electronAPI.connectDevice(deviceId);
      if (result.success) {
        addMirroringDevice(deviceId);

        // Remove from removedDevices and add to knownDevices when connecting
        const { removedDevices, knownDevices } = useDeviceStore.getState();
        if (removedDevices.some(d => d.id === deviceId) && device) {
          useDeviceStore.setState({
            removedDevices: removedDevices.filter(d => d.id !== deviceId),
            knownDevices: [...knownDevices, { ...device, lastSeen: Date.now() }]
          });
        }

        // Initialize audio state from settings
        const settings = await electronAPI.loadSettings();
        const displaySettings = settings.display as { enableAudio?: boolean } | undefined;
        const audioEnabled = displaySettings?.enableAudio !== false;
        if (audioEnabled) {
          setAudioEnabled(deviceId, true);
        }

        showToast(
          t("devices.toast.screenMirroringStarted", {
            deviceName: device?.name || deviceId,
          })
        );
        await loadDevices({ silent: true });
      } else {
        showToast(
          t("devices.toast.screenMirroringFailed") +
            `: ${result.error || t("devices.toast.unknownError")}`
        );
      }
    } finally {
      removeConnectingDevice(deviceId);
    }
  }, [addMirroringDevice, setAudioEnabled, t]);

  const disconnectDevice = useCallback(async (deviceId: string) => {
    // Optimistic removal first: the scrcpy process exit arrives while the IPC is still
    // in flight, and the exit listener must not also toast "disconnected".
    setStoppingDevices((prev) => new Set(prev).add(deviceId));
    removeMirroringDevice(deviceId);
    try {
      const result = await electronAPI.disconnectDevice(deviceId);
      const device = useDeviceStore.getState().devices.find((d) => d.id === deviceId);
      if (result.success) {
        showToast(
          t("devices.toast.screenMirroringStopped", {
            deviceName: device?.name || deviceId,
          })
        );
      } else {
        addMirroringDevice(deviceId);
        showToast(t("devices.toast.screenMirroringFailed"));
        // Roll the button back right away: "stopped" with a "mirroring" badge reads wrong.
        setStoppingDevices((prev) => {
          const next = new Set(prev);
          next.delete(deviceId);
          return next;
        });
      }
      // No immediate loadDevices here: stopping mirroring does not change ADB state (the
      // tracker owns that), and a full list re-render on this frame made the toast hitch
      // while scrcpy's window was being torn down.
    } finally {
      // Keep the completed state on the button long enough for its morph to settle.
      setTimeout(() => {
        setStoppingDevices((prev) => {
          const next = new Set(prev);
          next.delete(deviceId);
          return next;
        });
      }, 600);
    }
  }, [addMirroringDevice, removeMirroringDevice, t]);

  const handleRemoveDevice = useCallback((deviceId: string) => {
    // Remove from knownDevices and add to removedDevices
    const { knownDevices } = useDeviceStore.getState();
    const device = knownDevices.find(d => d.id === deviceId);
    
    if (device) {
      useDeviceStore.setState({
        knownDevices: knownDevices.filter(d => d.id !== deviceId),
        removedDevices: [...useDeviceStore.getState().removedDevices, device]
      });
        showToast(t("devices.toast.deviceRemoved"));
    }
  }, [t]);

  // Quick action handlers — optimistic like disconnectDevice: the IPC restarts scrcpy and
  // takes 100–500 ms; the control should answer the click at once and roll back on failure.
  const startRecord = useCallback(async (deviceId: string) => {
    addRecordingDevice(deviceId);
    const result = await electronAPI.startRecording(deviceId);
    if (result.success) {
      showToast(t("devices.toast.recordingStarted"));
    } else {
      removeRecordingDevice(deviceId);
      showToast(result.error || t("devices.toast.unknownError"));
    }
  }, [addRecordingDevice, removeRecordingDevice, t]);

  const stopRecord = useCallback(async (deviceId: string) => {
    removeRecordingDevice(deviceId);
    const result = await electronAPI.stopRecording(deviceId);
    if (result.success) {
      showToast(t("devices.toast.recordingStopped"));
    } else {
      addRecordingDevice(deviceId);
      showToast(result.error || t("devices.toast.unknownError"));
    }
  }, [addRecordingDevice, removeRecordingDevice, t]);

  const toggleAudio = useCallback(async (deviceId: string, enabled: boolean) => {
    setAudioEnabled(deviceId, enabled);
    const result = await electronAPI.toggleAudio(deviceId, enabled);
    if (result.success) {
      const status = enabled ? t("devices.toast.audioToggled").replace("{status}", t("devices.audio").toLowerCase()) : t("devices.toast.audioToggled").replace("{status}", "关闭");
      showToast(status);
    } else {
      setAudioEnabled(deviceId, !enabled);
      showToast(result.error || t("devices.toast.unknownError"));
    }
  }, [setAudioEnabled, t]);

  // Independent camera handlers
  const startCamera = useCallback(async (deviceId: string) => {
    const result = await electronAPI.startCamera(deviceId);
    if (result.success) {
      addCameraDevice(deviceId);
      showToast(t("devices.toast.cameraStarted"));
    } else {
      showToast(result.error || t("devices.toast.unknownError"));
    }
  }, [t, addCameraDevice]);

  const stopCamera = useCallback(async (deviceId: string) => {
    const result = await electronAPI.stopCamera(deviceId);
    if (result.success) {
      removeCameraDevice(deviceId);
      showToast(t("devices.toast.cameraStopped"));
    }
  }, [t, removeCameraDevice]);

  const openFileManager = useCallback((deviceId: string, deviceName: string, source: RefObject<HTMLElement | null>) => {
    setFileManagerDevice({ id: deviceId, name: deviceName, source });
  }, []);

  const closeFileManager = useCallback(() => {
    setFileManagerDevice(null);
  }, []);

  const connectWifiDevice = async () => {
    if (!wifiIp.trim()) {
      showToast(t("devices.toast.enterIpAddress"));
      return;
    }

    const deviceAddress = wifiIp.includes(":") ? wifiIp : `${wifiIp}:5555`;

    const result = await electronAPI.connectWifi(deviceAddress);
    if (result.success) {
      showToast(t("devices.toast.wifiConnected", { address: deviceAddress }));
      setWifiIp("");
      setShowWifiInput(false);
      
      // Remove from removedDevices and add to knownDevices when manually connecting
      const { removedDevices, knownDevices } = useDeviceStore.getState();
      if (removedDevices.some(d => d.id === deviceAddress)) {
        useDeviceStore.setState({
          removedDevices: removedDevices.filter(d => d.id !== deviceAddress),
          knownDevices: [...knownDevices, { id: deviceAddress, name: deviceAddress, type: "wifi", status: "connecting", lastSeen: Date.now() }]
        });
      }
      
      await loadDevices({ silent: true });
    } else {
      showToast(
        t("devices.toast.wifiConnectFailed") +
          `: ${result.error || t("devices.toast.unknownError")}`
      );
    }
  };

  const enableWifiMode = async (deviceId: string) => {
    showToast(t("devices.toast.enablingWifiMode", { deviceId }));
    const result = await electronAPI.enableTcpip(deviceId);

    if (result.success) {
      if (result.ip) {
        showToast(t("devices.toast.wifiModeEnabled", { ip: result.ip }));
        const wifiAddress = `${result.ip}:5555`;
        setTimeout(async () => {
          const connectResult = await electronAPI.connectWifi(wifiAddress);
          if (connectResult.success) {
            showToast(t("devices.toast.autoConnected", { ip: result.ip }));
            
            // Remove from removedDevices and add to knownDevices when enabling WiFi mode
            const { removedDevices, knownDevices } = useDeviceStore.getState();
            if (removedDevices.some(d => d.id === wifiAddress)) {
              useDeviceStore.setState({
                removedDevices: removedDevices.filter(d => d.id !== wifiAddress),
                knownDevices: [...knownDevices, { id: wifiAddress, name: result.ip || wifiAddress, type: "wifi" as const, status: "connecting", lastSeen: Date.now() }]
              });
            }
            
            await loadDevices({ silent: true });
          }
        }, 2000);
      } else {
        // 获取不到 IP 时显示错误提示并刷新设备列表
        showToast(result.error || t("devices.toast.wifiModeEnabledManual"));
        await loadDevices({ silent: true });
      }
    } else {
      showToast(
        t("devices.toast.wifiModeEnableFailed") +
          `: ${result.error || t("devices.toast.unknownError")}`
      );
    }
  };

  const connectAll = async () => {
    const disconnected = devices.filter(
      (d) => !mirroringDevices.includes(d.id) && d.status === "device"
    );
    if (disconnected.length === 0) {
      showToast(t("devices.toast.noDevicesToConnect"));
      return;
    }
    for (const device of disconnected) {
      await connectDevice(device.id);
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  };

  useEffect(() => {
    // Load immediately on mount so the card state reflects ADB before the first poll.
    let cancelled = false;
    let pollInterval: ReturnType<typeof setInterval> | undefined;
    loadDevices({ silent: true }).finally(() => {
      if (cancelled) return;
      setIsInitializing(false);
      // Silent polling every 10 seconds to update device status (reduced from 5s to save CPU)
      pollInterval = setInterval(() => {
        loadDevices({ silent: true, forceRefresh: true });
      }, 10000);
    });
    return () => {
      cancelled = true;
      if (pollInterval) clearInterval(pollInterval);
    };
  }, []);

  // Refresh device status when page becomes visible (e.g., after switching tabs)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Immediately refresh device status when page becomes visible
        loadDevices({ silent: true, forceRefresh: true });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // Merge knownDevices and devices to get complete device list with latest status
  // Use useMemo to avoid recalculating on every render
  const { allDevices, usbDevices, wifiDevices } = useMemo(() => {
    const deviceStatusMap = new Map(devices.map(d => [d.id, d.status]));

    // Build all devices list: use knownDevices (includes offline devices) but update status from devices
    const allDevicesMap = new Map();

    // First add all known devices
    for (const device of knownDevices) {
      allDevicesMap.set(device.id, {
        ...device,
        status: deviceStatusMap.get(device.id) ?? device.status,
        lastSeen: Date.now(),
      });
    }
    
    // Then add devices that are not in knownDevices yet
    for (const device of devices) {
      if (!allDevicesMap.has(device.id)) {
        allDevicesMap.set(device.id, device);
      }
    }
    
    const allDevicesList = Array.from(allDevicesMap.values());
    
    return {
      allDevices: allDevicesList,
      usbDevices: allDevicesList.filter((d) => d.type === "usb"),
      wifiDevices: allDevicesList.filter((d) => d.type === "wifi"),
    };
  }, [devices, knownDevices]);

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t("devices.title")}</h1>
        <div className="flex items-center gap-2">
          <RefreshButton
            onRefresh={() => loadDevices({ silent: false, forceRefresh: true })}
            labels={{
              refresh: t("devices.refresh"),
              refreshing: t("devices.refreshButton.refreshing"),
              updated: t("devices.refreshButton.updated"),
            }}
            sound={soundEnabled}
            className="h-8"
          />
          <Button variant="primary" size="sm" onClick={connectAll}>
            {t("devices.connectAll")}
          </Button>
        </div>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-base font-medium text-muted-foreground">
          <Usb size={16} />
          {t("devices.usbDevices")}
        </h2>
        <div className="relative flex flex-col gap-3" id="usb-devices">
          <AnimatePresence initial={false} mode="popLayout">
            {usbDevices.map((device) => {
              // device.status is already updated with latest ADB status
              return (
                <DeviceCard
                  key={device.id}
                  device={device}
                  isConnected={device.status === "device"}
                  isMirroring={mirroringDevices.includes(device.id)}
                  isConnecting={connectingDevices.includes(device.id)}
                  isStopping={stoppingDevices.has(device.id)}
                  onConnect={connectDevice}
                  onDisconnect={disconnectDevice}
                  onEnableWifi={enableWifiMode}
                  onStartRecord={startRecord}
                  onStopRecord={stopRecord}
                  onToggleAudio={toggleAudio}
                  onStartCamera={startCamera}
                  onStopCamera={stopCamera}
                  onOpenFileManager={openFileManager}
                  onRemove={handleRemoveDevice}
                />
              );
            })}
          </AnimatePresence>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="flex items-center gap-2 text-base font-medium text-muted-foreground">
          <Wifi size={16} />
          {t("devices.wifiDevices")}
        </h2>

        {/* One row for both states: the add button's box grows into the input row on the
            drawer curve; content that exists on one side only fades out early on the way
            out and fades in once the box is mostly there. */}
        <motion.div
          layout={!reduce}
          transition={{ layout: ROW_LAYOUT }}
          className="relative"
        >
          <AnimatePresence initial={false} mode="popLayout">
            {showWifiInput ? (
              <motion.div
                key="input"
                layout={!reduce}
                transition={{ layout: ROW_LAYOUT }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: reduce ? ROW_FADE : ROW_CONTENT_IN }}
                exit={{ opacity: 0, transition: ROW_CONTENT_OUT }}
              >
                <PresenceGate>
                  {({ isPresent }) => (
                    // The row stays on screen for a moment after it starts folding.
                    <div inert={!isPresent} className="flex items-center gap-2">
                      <Input
                        className="flex-1"
                        placeholder={t("devices.inputIpPlaceholder")}
                        value={wifiIp}
                        onChange={setWifiIp}
                        autoFocus
                        onKeyDown={(e) => e.key === "Enter" && connectWifiDevice()}
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={connectWifiDevice}
                      >
                        {t("devices.connectBtn")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setShowWifiInput(false);
                          setWifiIp("");
                        }}
                      >
                        {t("devices.cancel")}
                      </Button>
                    </div>
                  )}
                </PresenceGate>
              </motion.div>
            ) : (
              <motion.div
                key="add"
                layout={!reduce}
                transition={{ layout: ROW_LAYOUT }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: reduce ? ROW_FADE : ROW_CONTENT_IN }}
                exit={{ opacity: 0, transition: ROW_CONTENT_OUT }}
              >
                <Button
                  ref={addWifiRef}
                  variant="outline"
                  size="sm"
                  onClick={() => setShowWifiInput(true)}
                >
                  <Plus size={14} />
                  {t("devices.addWifiDevice")}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Position only: a card joining grows the list, which must not scale the cards. */}
        <motion.div
          layout={reduce ? false : "position"}
          transition={{ layout: ROW_LAYOUT }}
          className="relative flex flex-col gap-3"
          id="wifi-devices"
        >
          <AnimatePresence initial={false} mode="popLayout">
            {wifiDevices.map((device) => {
              // device.status is already updated with latest ADB status
              return (
                <DeviceCard
                  key={device.id}
                  device={device}
                  isConnected={device.status === "device"}
                  isMirroring={mirroringDevices.includes(device.id)}
                  isConnecting={connectingDevices.includes(device.id)}
                  isStopping={stoppingDevices.has(device.id)}
                  onConnect={connectDevice}
                  onDisconnect={disconnectDevice}
                  onStartRecord={startRecord}
                  onStopRecord={stopRecord}
                  onToggleAudio={toggleAudio}
                  onStartCamera={startCamera}
                  onStopCamera={stopCamera}
                  onOpenFileManager={openFileManager}
                  onRemove={handleRemoveDevice}
                />
              );
            })}
          </AnimatePresence>
        </motion.div>
      </section>

      <AnimatePresence>
        {allDevices.length === 0 && (
          <motion.div
            key="empty"
            layout={reduce ? false : "position"}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15, ease: EASE_OUT } }}
            transition={{ duration: 0.2, ease: EASE_OUT, layout: ROW_LAYOUT }}
            className="flex flex-col items-center gap-3 py-16 text-muted-foreground"
          >
            {isInitializing ? (
              <>
                <Loader size={48} label={t("devices.detectingDevices")} />
                <p className="text-sm">{t("devices.detectingDevices")}</p>
              </>
            ) : (
              <>
                <Smartphone size={48} strokeWidth={1.2} className="opacity-30" />
                <p className="text-sm text-foreground">{t("devices.noDevices")}</p>
                <span className="text-xs">{t("devices.noDevicesDesc")}</span>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {fileManagerDevice && (
        <FileManager
          deviceId={fileManagerDevice.id}
          deviceName={fileManagerDevice.name}
          sourceRef={fileManagerDevice.source}
          onClose={closeFileManager}
        />
      )}
    </div>
  );
}
