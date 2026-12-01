import { useEffect } from "react";
import { electronAPI } from "../utils/electron";
import { showToast } from "../utils/toast";
import { useDeviceStore, type Device } from "../store/deviceStore";
import type { DeviceInfo } from "../types/electron";
import i18n from "../i18n";

export type LoadDevicesOptions = {
  silent?: boolean;
  forceRefresh?: boolean;
};

/** Shared across all callers so concurrent loads collapse onto one ADB poll. */
let inFlight: Promise<void> | null = null;
let pendingForceRefresh = false;

async function runLoadDevices(options: LoadDevicesOptions): Promise<void> {
  const silent = options.silent ?? false;
  const forceRefresh = options.forceRefresh ?? false;
  if (!silent) {
    useDeviceStore.getState().setDevicesRefreshing(true);
  }

  try {
    let retryCount = 0;
    const maxRetries = 3;
    /** Outcome of this loadDevices call — only bulk-offline on definitive failure/empty after retries. */
    let loadSucceededWithList = false;
    let definitiveEmptyOrFailure = false;

    while (retryCount < maxRetries) {
      try {
        const result = await electronAPI.adbDevices();
        if (result.success && result.devices) {
          const currentDevices = result.devices as DeviceInfo[];

          // Successful non-empty list: apply merge and stop. Never re-poll to "confirm offline".
          if (currentDevices.length > 0) {
            const now = Date.now();
            const known = useDeviceStore.getState().knownDevices;
            const removed = useDeviceStore.getState().removedDevices;

            const currentDeviceMap = new Map(currentDevices.map(d => [d.id, d]));

            const mergedDevices: Device[] = currentDevices.map(device => {
              const existing = known.find(d => d.id === device.id);
              if (existing) {
                return {
                  ...device,
                  lastSeen: now,
                  name: device.name !== "Unknown Device" ? device.name : existing.name,
                };
              }
              return { ...device, lastSeen: now };
            });

            const updatedKnown: Device[] = known.map((knownDevice): Device => {
              const current = currentDeviceMap.get(knownDevice.id);
              if (current) {
                return {
                  ...knownDevice,
                  name: current.name !== "Unknown Device" ? current.name : knownDevice.name,
                  status: current.status,
                  lastSeen: now,
                };
              }
              // Not in ADB list: only flip offline after the 15s grace window (avoids USB jitter).
              if (now - (knownDevice.lastSeen || 0) > 15000) {
                return { ...knownDevice, status: "offline" };
              }
              return knownDevice;
            });

            for (const device of currentDevices) {
              const isInUpdatedKnown = updatedKnown.find(d => d.id === device.id);
              const wasRemoved = removed.some(d => d.id === device.id);
              const isUsbDevice = device.status === "device" && !device.id.includes(":");

              if (!isInUpdatedKnown && (!wasRemoved || isUsbDevice)) {
                updatedKnown.push({
                  ...device,
                  lastSeen: now,
                  name: device.name !== "Unknown Device" ? device.name : device.id,
                });
              }
            }

            useDeviceStore.setState({ devices: mergedDevices, knownDevices: updatedKnown });
            loadSucceededWithList = true;

            if (forceRefresh) {
              // A Wi-Fi device the tracker just removed is already "offline", so the
              // reconnect window is time-based: missing for 10 s, retried for a minute.
              const wifiDevicesNeedingReconnect = updatedKnown.filter(d => {
                if (d.type !== "wifi") return false;
                if (currentDevices.some(curr => curr.id === d.id)) return false;
                const missingFor = now - (d.lastSeen || 0);
                return missingFor > 10000 && missingFor < 60000;
              });

              for (const device of wifiDevicesNeedingReconnect) {
                setTimeout(() => {
                  electronAPI.connectWifi(device.id);
                }, 2000);
              }
            }

            break;
          }

          // success + empty list: retry then mark empty only if still empty after retries
          retryCount++;
          if (retryCount < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, retryCount - 1)));
            continue;
          }
          definitiveEmptyOrFailure = true;
        } else {
          // ADB command failed
          retryCount++;
          if (retryCount < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, retryCount - 1)));
            continue;
          }
          definitiveEmptyOrFailure = true;
        }
      } catch (error) {
        console.error("Failed to load devices:", error);
        retryCount++;
        if (retryCount < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 500 * Math.pow(2, retryCount - 1)));
          continue;
        }
        definitiveEmptyOrFailure = true;
      }
    }

    // Bulk offline only when this attempt never got a non-empty success (no second unconditional poll)
    if (!loadSucceededWithList && definitiveEmptyOrFailure) {
      console.warn("ADB empty/failed after retries, marking known devices offline");
      const known = useDeviceStore.getState().knownDevices;
      const now = Date.now();
      const updatedKnown: Device[] = known.map(knownDevice => ({
        ...knownDevice,
        status: "offline",
        lastSeen: now,
      }));
      useDeviceStore.setState({
        devices: [],
        knownDevices: updatedKnown,
      });
    }
  } finally {
    if (!silent) {
      useDeviceStore.getState().setDevicesRefreshing(false);
    }
  }
}

/**
 * Load the ADB device list into the store. Concurrent calls await the same
 * in-flight promise; a forced call that arrives mid-flight re-runs once after.
 */
export async function loadDevices(options: LoadDevicesOptions = {}): Promise<void> {
  if (inFlight) {
    if (options.forceRefresh) {
      pendingForceRefresh = true;
    }
    return inFlight;
  }

  const run = runLoadDevices(options).finally(() => {
    inFlight = null;
    if (pendingForceRefresh) {
      pendingForceRefresh = false;
      void loadDevices({ silent: true, forceRefresh: true });
    }
  });
  inFlight = run;
  return run;
}

/** App-level IPC bindings for scrcpy/camera lifecycle and tracker device changes. */
export function useDeviceEvents(): void {
  useEffect(() => {
    const handleScrcpyExit = async (deviceId: string) => {
      console.log(`Scrcpy exited for device: ${deviceId}`);

      // If already removed from mirroringDevices, disconnectDevice handled it — skip the toast.
      const currentMirroringDevices = useDeviceStore.getState().mirroringDevices;
      if (!currentMirroringDevices.includes(deviceId)) {
        console.log(`Device ${deviceId} already removed from mirroringDevices, skipping toast`);
        return;
      }

      useDeviceStore.getState().removeMirroringDevice(deviceId);
      const device = useDeviceStore.getState().devices.find((d) => d.id === deviceId);
      // Use i18n.t directly so the toast follows the current language.
      showToast(
        i18n.t("devices.toast.screenMirroringDisconnected", {
          deviceName: device?.name || deviceId,
        })
      );
      await loadDevices({ silent: true });
    };

    const handleCameraExit = (deviceId: string) => {
      console.log(`Camera exited for device: ${deviceId}`);
      useDeviceStore.getState().removeCameraDevice(deviceId);
      showToast(i18n.t("devices.toast.cameraStopped"));
    };

    const handleScrcpyStarted = (deviceId: string) => {
      console.log(`Scrcpy started for device: ${deviceId}`);
      useDeviceStore.getState().addMirroringDevice(deviceId);
    };

    const handleDeviceChange = (
      _event: unknown,
      data: { type: "add" | "change" | "remove"; device: DeviceInfo }
    ) => {
      if (!data || !data.device) return;
      const { type, device } = data;
      const now = Date.now();
      const state = useDeviceStore.getState();

      if (type === "remove") {
        const updatedKnown: Device[] = state.knownDevices.map((d): Device =>
          d.id === device.id ? { ...d, status: "offline" } : d
        );
        useDeviceStore.setState({
          knownDevices: updatedKnown,
          devices: state.devices.filter(d => d.id !== device.id),
        });
        return;
      }

      if (type !== "add" && type !== "change") return;

      const resolvedName = device.name !== "Unknown Device" ? device.name : null;
      const existingKnown = state.knownDevices.find(d => d.id === device.id);
      const updatedKnown: Device[] = existingKnown
        ? state.knownDevices.map((d): Device =>
            d.id === device.id
              ? {
                  ...d,
                  name: resolvedName ?? d.name,
                  type: device.type,
                  status: device.status,
                  lastSeen: now,
                }
              : d
          )
        : [
            ...state.knownDevices,
            {
              id: device.id,
              name: resolvedName ?? device.id,
              type: device.type,
              status: device.status,
              lastSeen: now,
            },
          ];

      // Only ADB-ready/authorizing states stay in the live device list.
      const isVisible =
        device.status === "device" ||
        device.status === "unauthorized" ||
        device.status === "recovery";
      const existingInDevices = state.devices.find(d => d.id === device.id);

      let updatedDevices: Device[];
      if (!isVisible) {
        updatedDevices = state.devices.filter(d => d.id !== device.id);
      } else if (existingInDevices) {
        updatedDevices = state.devices.map((d): Device =>
          d.id === device.id
            ? {
                ...d,
                name: resolvedName ?? d.name,
                type: device.type,
                status: device.status,
                lastSeen: now,
              }
            : d
        );
      } else {
        updatedDevices = [
          ...state.devices,
          {
            id: device.id,
            name: resolvedName ?? device.id,
            type: device.type,
            status: device.status,
            lastSeen: now,
          },
        ];
      }

      useDeviceStore.setState({ knownDevices: updatedKnown, devices: updatedDevices });
    };

    // Bind all event listeners once at app level.
    if (typeof electronAPI.onScrcpyExit === "function") {
      electronAPI.onScrcpyExit(handleScrcpyExit);
    }
    if (typeof electronAPI.onScrcpyStarted === "function") {
      electronAPI.onScrcpyStarted(handleScrcpyStarted);
    }
    if (typeof electronAPI.onCameraExit === "function") {
      electronAPI.onCameraExit(handleCameraExit);
    }
    if (typeof electronAPI.onDeviceChange === "function") {
      electronAPI.onDeviceChange(handleDeviceChange);
    }

    return () => {
      if (typeof electronAPI.removeScrcpyExitListener === "function") {
        electronAPI.removeScrcpyExitListener();
      }
      if (typeof electronAPI.removeScrcpyStartedListener === "function") {
        electronAPI.removeScrcpyStartedListener();
      }
      if (typeof electronAPI.removeCameraExitListener === "function") {
        electronAPI.removeCameraExitListener();
      }
      if (typeof electronAPI.removeDeviceChangeListener === "function") {
        electronAPI.removeDeviceChangeListener();
      }
    };
  }, []);
}
