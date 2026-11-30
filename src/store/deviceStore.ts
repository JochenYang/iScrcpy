import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { DeviceStatus } from "../types/electron";

export interface Device {
  id: string;
  name: string;
  type: "usb" | "wifi";
  status: DeviceStatus;
  lastSeen?: number;
}

interface DeviceStore {
  devices: Device[];
  knownDevices: Device[];
  removedDevices: Device[];
  mirroringDevices: string[];
  recordingDevices: string[];
  audioEnabledDevices: string[];
  cameraDevices: string[];
  connectingDevices: string[];
  devicesRefreshing: boolean;
  updateKnownDevice: (device: Device) => void;
  removeKnownDevice: (deviceId: string) => void;
  addMirroringDevice: (deviceId: string) => void;
  removeMirroringDevice: (deviceId: string) => void;
  addRecordingDevice: (deviceId: string) => void;
  removeRecordingDevice: (deviceId: string) => void;
  setAudioEnabled: (deviceId: string, enabled: boolean) => void;
  addCameraDevice: (deviceId: string) => void;
  removeCameraDevice: (deviceId: string) => void;
  addConnectingDevice: (deviceId: string) => void;
  removeConnectingDevice: (deviceId: string) => void;
  setDevicesRefreshing: (refreshing: boolean) => void;
  isDeviceMirroring: (deviceId: string) => boolean;
  isDeviceRecording: (deviceId: string) => boolean;
  isAudioEnabled: (deviceId: string) => boolean;
  isCameraActive: (deviceId: string) => boolean;
}

interface PersistedDevice {
  id: string;
  name: string;
  type: "usb" | "wifi";
  status: DeviceStatus;
  lastSeen?: number;
}

interface PersistedDeviceState {
  knownDevices: PersistedDevice[];
  removedDevices: PersistedDevice[];
}

const DEVICE_STATUSES: DeviceStatus[] = [
  "device",
  "offline",
  "unauthorized",
  "recovery",
  "connecting",
];

/** Map pre-W14 persisted values and unknown ADB strings onto the closed status union. */
function normalizeStatus(status: unknown): DeviceStatus {
  if (status === "connected") return "device";
  if (status === "disconnected") return "offline";
  if (typeof status === "string" && (DEVICE_STATUSES as string[]).includes(status)) {
    return status as DeviceStatus;
  }
  return "offline";
}

function normalizePersistedDevices(value: unknown): PersistedDevice[] {
  if (!Array.isArray(value)) return [];
  const result: PersistedDevice[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.id !== "string" || typeof record.name !== "string") continue;
    if (record.type !== "usb" && record.type !== "wifi") continue;
    result.push({
      id: record.id,
      name: record.name,
      type: record.type,
      status: normalizeStatus(record.status),
      lastSeen: typeof record.lastSeen === "number" ? record.lastSeen : undefined,
    });
  }
  return result;
}

export const useDeviceStore = create<DeviceStore>()(
  persist(
    (set, get) => ({
      devices: [],
      knownDevices: [],
      removedDevices: [],
      mirroringDevices: [],
      recordingDevices: [],
      audioEnabledDevices: [],
      cameraDevices: [],
      connectingDevices: [],
      devicesRefreshing: false,

      updateKnownDevice: (device) => {
        const knownDevices = get().knownDevices;
        const existingIndex = knownDevices.findIndex(d => d.id === device.id);
        const updatedKnown = [...knownDevices];

        if (existingIndex >= 0) {
          updatedKnown[existingIndex] = { ...device, lastSeen: Date.now() };
        } else {
          updatedKnown.push({ ...device, lastSeen: Date.now() });
        }

        set({ knownDevices: updatedKnown });
      },

      removeKnownDevice: (deviceId) => {
        set((state) => {
          const deviceToRemove = state.knownDevices.find(d => d.id === deviceId);
          const alreadyRemoved = state.removedDevices.some(d => d.id === deviceId);
          return {
            knownDevices: state.knownDevices.filter(d => d.id !== deviceId),
            removedDevices: deviceToRemove && !alreadyRemoved
              ? [...state.removedDevices, deviceToRemove]
              : state.removedDevices,
          };
        });
      },

      addMirroringDevice: (deviceId) =>
        set((state) => ({
          mirroringDevices: state.mirroringDevices.includes(deviceId)
            ? state.mirroringDevices
            : [...state.mirroringDevices, deviceId],
        })),

      removeMirroringDevice: (deviceId) =>
        set((state) => ({
          mirroringDevices: state.mirroringDevices.filter(id => id !== deviceId),
        })),

      addRecordingDevice: (deviceId) =>
        set((state) => ({
          recordingDevices: state.recordingDevices.includes(deviceId)
            ? state.recordingDevices
            : [...state.recordingDevices, deviceId],
        })),

      removeRecordingDevice: (deviceId) =>
        set((state) => ({
          recordingDevices: state.recordingDevices.filter(id => id !== deviceId),
        })),

      setAudioEnabled: (deviceId, enabled) =>
        set((state) => ({
          audioEnabledDevices: enabled
            ? state.audioEnabledDevices.includes(deviceId)
              ? state.audioEnabledDevices
              : [...state.audioEnabledDevices, deviceId]
            : state.audioEnabledDevices.filter(id => id !== deviceId),
        })),

      addCameraDevice: (deviceId) =>
        set((state) => ({
          cameraDevices: state.cameraDevices.includes(deviceId)
            ? state.cameraDevices
            : [...state.cameraDevices, deviceId],
        })),

      removeCameraDevice: (deviceId) =>
        set((state) => ({
          cameraDevices: state.cameraDevices.filter(id => id !== deviceId),
        })),

      addConnectingDevice: (deviceId) =>
        set((state) => ({
          connectingDevices: state.connectingDevices.includes(deviceId)
            ? state.connectingDevices
            : [...state.connectingDevices, deviceId],
        })),

      removeConnectingDevice: (deviceId) =>
        set((state) => ({
          connectingDevices: state.connectingDevices.filter(id => id !== deviceId),
        })),

      setDevicesRefreshing: (refreshing) => set({ devicesRefreshing: refreshing }),

      isDeviceMirroring: (deviceId) => get().mirroringDevices.includes(deviceId),
      isDeviceRecording: (deviceId) => get().recordingDevices.includes(deviceId),
      isAudioEnabled: (deviceId) => get().audioEnabledDevices.includes(deviceId),
      isCameraActive: (deviceId) => get().cameraDevices.includes(deviceId),
    }),
    {
      name: "device-storage",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      migrate: (persistedState) => {
        const state =
          persistedState && typeof persistedState === "object"
            ? (persistedState as Record<string, unknown>)
            : {};
        return {
          knownDevices: normalizePersistedDevices(state.knownDevices),
          removedDevices: normalizePersistedDevices(state.removedDevices),
        };
      },
      partialize: (state): PersistedDeviceState => ({
        knownDevices: state.knownDevices.map(d => ({
          id: d.id,
          name: d.name,
          type: d.type,
          status: d.status,
          lastSeen: d.lastSeen,
        })),
        removedDevices: state.removedDevices.map(d => ({
          id: d.id,
          name: d.name,
          type: d.type,
          status: d.status,
          lastSeen: d.lastSeen,
        })),
      }),
    }
  )
);
