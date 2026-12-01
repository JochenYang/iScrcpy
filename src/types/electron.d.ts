// File dialog options
export interface FileDialogOptions {
  defaultPath?: string;
  title?: string;
  filters?: { name: string; extensions: string[] }[];
}

/**
 * Device connection state. Mirrored from the ADB `devices` state column so the
 * UI never has to guess: the tracker and `adb devices -l` both emit these values.
 * Mirroring/recording/camera are session state and live in deviceStore, not here.
 */
export type DeviceStatus =
  | "device" // ADB ready
  | "offline" // not listed by adb, or adb reports offline / unknown state
  | "unauthorized" // needs on-device authorization
  | "recovery"
  | "connecting"; // app-level only: `adb connect` in flight

// Device info
export interface DeviceInfo {
  id: string;
  name: string;
  type: "usb" | "wifi";
  status: DeviceStatus;
}

// Display settings
export interface DisplaySettings {
  maxSize: number;
  maxSizeMode: 'preset' | 'custom'; // Track whether user selected preset or custom
  customMaxSize: number;
  videoBitrate: number;
  frameRate: number;
  buffer: number; // Buffer size in milliseconds for smoother video (default: 50)
  alwaysOnTop: boolean;
  fullscreen: boolean;
  stayAwake: boolean;
  enableVideo: boolean;
  enableAudio: boolean;
  record: boolean;
  recordAudio: boolean;
  recordPath: string;
  recordTimeLimit: number;
  camera: boolean;
  cameraId: string;
  /** Empty string emits no --camera-facing (scrcpy picks the first camera). */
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

// Encoding settings
export interface EncodingSettings {
  videoCodec: string;
  videoEncoder?: string;
  audioCodec: string;
  audioEncoder?: string;
  bitrateMode: string;
  ignoreVideoEncoderConstraints?: boolean;
  hwdec?: string;
}

// Server settings
export interface ServerSettings {
  tunnelMode: string;
  cleanup: boolean;
  scrcpyPath?: string;
  adbPath?: string;
  /** GitHub mirror for update checks/downloads: direct first (auto), never, or always. */
  updateMirror?: "auto" | "direct" | "proxy";
}

// Full settings
export interface Settings {
  display: DisplaySettings;
  encoding: EncodingSettings;
  server: ServerSettings;
  logLevel: string;
  deviceHistory: DeviceHistory[];
}

// Device history
export interface DeviceHistory {
  id: string;
  name: string;
  ip: string;
  port: number;
  lastConnected: number;
  autoConnect: boolean;
}

// Version info
export interface VersionInfo {
  version: string;
}

// Log level info
export interface LogLevelInfo {
  level: string;
}

// Log statistics
export interface LogStats {
  count: number;
  size: string;
}

// Clear logs result
export interface ClearLogsResult {
  success: boolean;
  count: number;
  error?: string;
}

// File entry for file manager
export interface FileEntry {
  name: string;
  path: string;
  type: "file" | "directory";
  size: string;
  modified: number;
}

// File manager result
export interface FileListResult {
  success: boolean;
  files?: FileEntry[];
  currentPath?: string;
  error?: string;
}

// Camera / display targets reported by scrcpy --list-cameras / --list-displays
export interface DeviceTargetListResult {
  success: boolean;
  raw: string;
  items: string[];
  error?: string;
}

// Electron API interface
export interface ElectronAPI {
  // Device management
  adbDevices: () => Promise<{ success: boolean; devices?: DeviceInfo[]; error?: string }>;
  connectWifi: (deviceId: string) => Promise<{ success: boolean; error?: string }>;
  enableTcpip: (deviceId: string) => Promise<{ success: boolean; ip?: string; error?: string }>;
  connectDevice: (deviceId: string) => Promise<{ success: boolean; deviceId?: string; error?: string }>;
  disconnectDevice: (deviceId: string) => Promise<{ success: boolean }>;

  // File manager
  listDeviceFiles: (deviceId: string, path: string) => Promise<FileListResult>;
  downloadDeviceFile: (deviceId: string, devicePath: string, savePath: string) => Promise<{ success: boolean; error?: string }>;
  uploadFileToDevice: (deviceId: string, filePath: string, devicePath: string) => Promise<{ success: boolean; error?: string }>;
  deleteDeviceFile: (deviceId: string, devicePath: string) => Promise<{ success: boolean; error?: string }>;
  createDeviceFolder: (deviceId: string, devicePath: string) => Promise<{ success: boolean; error?: string }>;
  installApk: (deviceId: string, apkPath: string) => Promise<{ success: boolean; packageName?: string; error?: string }>;

  // Quick actions for device
  startRecording: (deviceId: string) => Promise<{ success: boolean; error?: string }>;
  stopRecording: (deviceId: string) => Promise<{ success: boolean; error?: string }>;
  toggleAudio: (deviceId: string, enabled: boolean) => Promise<{ success: boolean; error?: string }>;
  toggleCamera: (deviceId: string, enabled: boolean) => Promise<{ success: boolean; error?: string }>;

  // Camera (independent from mirroring)
  startCamera: (deviceId: string) => Promise<{ success: boolean; error?: string }>;
  stopCamera: (deviceId: string) => Promise<{ success: boolean }>;

  // Scrcpy event listeners — each returns an unsubscribe function (precise removal;
  // the removeXxxListener variants clear every listener for that event and exist only
  // for the App-level owner in useDeviceEvents).
  onScrcpyExit: (callback: (deviceId: string) => void) => () => void;
  removeScrcpyExitListener: () => void;
  onScrcpyStarted: (callback: (deviceId: string) => void) => () => void;
  removeScrcpyStartedListener: () => void;

  // Camera exit event listeners
  onCameraExit: (callback: (deviceId: string) => void) => () => void;
  removeCameraExitListener: () => void;

  // Device change listeners — payload mirrors what main.ts sends for tracker add/change/remove
  onDeviceChange: (callback: (event: any, data: { type: "add" | "change" | "remove"; device: DeviceInfo }) => void) => () => void;
  removeDeviceChangeListener: () => void;

  // Device history
  getDeviceHistory: () => Promise<{
    history: Array<{
      id: string;
      name: string;
      ip: string;
      port: number;
      lastConnected: number;
      autoConnect: boolean;
    }>;
  }>;
  removeDeviceHistory: (deviceId: string) => Promise<{ success: boolean }>;
  clearDeviceHistory: () => Promise<{ success: boolean }>;
  updateDeviceAutoConnect: (deviceId: string, autoConnect: boolean) => Promise<{ success: boolean }>;

  // Log level
  getLogLevel: () => Promise<LogLevelInfo>;
  setLogLevel: (level: string) => Promise<{ success: boolean; level?: string; error?: string }>;
  getLogStats: () => Promise<LogStats>;
  clearLogs: () => Promise<ClearLogsResult>;

  // Settings - supports single type or batch save
  saveSettings: (type: string | { display?: object; encoding?: object; server?: object }, settings?: object) => Promise<{ success: boolean }>;
  loadSettings: () => Promise<{
    display?: DisplaySettings;
    encoding?: EncodingSettings;
    server?: ServerSettings;
    /** Mirrored by theme.tsx so the main process can paint the window in the saved theme. */
    ui?: { theme: "light" | "dark" };
    logLevel?: string;
    deviceHistory?: DeviceHistory[];
  }>;

  // Version info
  getAppVersion: () => Promise<VersionInfo>;
  getVersion: () => Promise<{ success: boolean; version?: string; error?: string }>;
  getAdbVersion: () => Promise<{ success: boolean; version?: string; error?: string }>;
  getElectronVersion: () => Promise<VersionInfo>;
  getChromeVersion: () => Promise<VersionInfo>;

  // Encoder management
  getEncoders: (deviceId: string, codec: string) => Promise<{
    success: boolean;
    encoders?: Array<{
      name: string;
      type: "video" | "audio";
      codec: string;
      isHardware: boolean;
      isRecommended: boolean;
    }>;
    error?: string;
  }>;

  // Device cameras / displays (scrcpy --list-cameras / --list-displays)
  listCameras: (deviceId: string) => Promise<DeviceTargetListResult>;
  listDisplays: (deviceId: string) => Promise<DeviceTargetListResult>;

  // Window controls
  windowMinimize: () => void;
  windowMaximize: () => void;
  windowClose: () => void;

  // Close confirmation
  onShowCloseConfirm: (callback: () => void) => void;
  removeCloseConfirmListener: () => void;
  sendCloseConfirmResult: (result: { minimizeToTray: boolean }) => void;
  /** Mirrors the renderer's theme into settings so the window colour can follow it at launch. */
  setTheme: (theme: "light" | "dark") => Promise<void>;
  quitApp: () => Promise<void>;

  // Quit animation
  onQuitAnimation: (callback: () => void) => void;
  removeQuitAnimationListener: () => void;

  // File operations
  openFolder: (path: string) => void;
  openLogsFolder: () => void;
  openExternal: (url: string) => void;
  selectFolder: (defaultPath: string) => Promise<{ success: boolean; path?: string }>;
  selectFile: (options: FileDialogOptions) => Promise<{ success: boolean; path?: string }>;
  getScrcpyPath: () => Promise<string>;
  getAdbPath: () => Promise<string>;
  setScrcpyPath: (path: string) => Promise<{ success: boolean }>;
  setAdbPath: (path: string) => Promise<{ success: boolean }>;

  // Update checking
  checkForUpdates: () => Promise<{
    success: boolean;
    updateAvailable: boolean;
    currentVersion: string;
    latestVersion?: string;
    releaseNotes?: string;
    downloadUrl?: string;
    publishedAt?: string;
    error?: string;
  }>;
  downloadUpdate: (downloadUrl: string) => Promise<{
    success: boolean;
    downloadPath?: string;
    /** True when the asset was fetched through the gh-proxy.com mirror. */
    viaProxy?: boolean;
    error?: string;
  }>;
  installUpdate: (installerPath: string) => Promise<{ success: boolean; error?: string }>;
  onDownloadProgress: (callback: (event: any, progress: number) => void) => void;
  removeDownloadProgressListener: () => void;

  // Language change notification for tray
  notifyLanguageChange: (lang: string) => void;
  setTrayTranslations: (translations: Record<string, { showWindow: string; quit: string; tooltip: string }>) => void;
}

// Extend Window interface
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
