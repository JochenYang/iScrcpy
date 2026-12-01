# iScrcpy User Guide

iScrcpy is an Android device mirroring tool based on [scrcpy](https://github.com/Genymobile/scrcpy), providing a clean GUI and rich customization options.

## Table of Contents

- [Quick Start](#quick-start)
- [Connecting Devices](#connecting-devices)
- [Display Settings](#display-settings)
- [Recording](#recording)
- [Window Settings](#window-settings)
- [Camera Mirroring](#camera-mirroring)
- [Encoding Settings](#encoding-settings)
- [Server Settings](#server-settings)
- [FAQ](#faq)
- [Hotkeys](#hotkeys)
- [Support](#support)
- [License](#license)

---

## Quick Start

### System Requirements

- Windows 10/11
- Android 5.0+ device
- USB debugging enabled
- Or WiFi network connection

### First Use

1. Download and install iScrcpy
2. Connect your Android device to the computer
3. Authorize USB debugging on your device
4. Click "Start Mirroring" on the device card

### Interface Overview

**Title bar**

- The logo at the top-left is also the sidebar toggle: hover it to reveal the collapse/expand icon
- Theme toggle: switches between light and dark (dark by default); the transition expands as a circle from the click point
- Interface sounds: on/off, off by default
- Language menu: 简体中文, English, 日本語, 한국어, Español, Français, Türkçe
- Minimize / Maximize / Close. Closing asks whether to minimize to the tray (keep running in the background) or quit

**Sidebar**

- Pages: Devices, Display, Encoding, Server, Logs, About
- Collapsed sidebar becomes an icon rail; hover an icon to see its name in a tooltip

Notifications (mirroring started, recording started, errors…) appear as toasts at the top center of the window. Hints on buttons use tooltips; confirmations use dialogs.

---

## Connecting Devices

### USB Connection

1. Connect your phone to the computer using a USB cable
2. Tap "Allow" on the authorization prompt
3. The device will appear in the USB devices list
4. Click "Start Mirroring"

### WiFi Connection

**Method 1: Using TCP/IP Mode**

1. First connect via USB
2. Click "Enable WiFi" on the device card
3. Wait for the device IP to be obtained successfully
4. Disconnect USB and use WiFi connection

**Method 2: Manual Connection**

1. Ensure phone and computer are on the same network
2. Enable Developer Options → Wireless debugging on your phone
3. Click "Add WiFi Device"
4. Enter the device IP address (e.g., `192.168.1.100:5555`)

### Device Card

Each device has a card with its name, id, a USB/WiFi badge and a status badge: Mirroring, Connecting, Connected, Unauthorized, Offline or Starting… A `REC` badge is shown while a session recording is running.

| Control | When shown | Function |
|---------|------------|----------|
| Start Mirroring / Stop Mirroring | Always | Launch or stop the mirror for this device |
| Enable WiFi | USB device, connected | Switch the device to WiFi mode (TCP/IP) |
| Camera | Always | Open or close an independent camera window for this device |
| File Manager | Connected | Browse the device storage, upload / download / delete files and folders |
| Install APK | Connected | Install an APK from the computer |
| Record | Mirroring | Start / stop a recording for the current session (does not change the Auto Record setting) |
| Mute / Unmute | Mirroring | Toggle audio for the current session only |
| Remove device | Not mirroring | Remove the device from the list |

The page header also offers Refresh, Connect All (start mirroring on every connected device) and Add WiFi Device.

---

## Display Settings

Go to the "Display" tab. The page is split into four segments selected at the top: **Video & audio**, **Input & window**, **Recording** and **Display & camera**. Click "Save Settings" in the top-right corner to apply your changes. Below the segments, the **Command Preview** shows the scrcpy command line that will be launched, with a Copy button.

### Video & Audio

| Option | Description | Default |
|--------|-------------|---------|
| Enable Video | Toggle video stream | On |
| Enable Audio | Toggle audio stream | On |
| Audio Source | Output (default): forwards all device audio and mutes on-device playback; Playback: captures app audio (Android 13+) and keeps it playing on the device; Microphone: captures the device microphone | Output |
| Keep Playing on Device | Playback source only: play audio on the device while forwarding it | Off |
| Max Resolution | Limit the longest edge: Original, 480p, 720p, 1080p, 2K, 4K, or a Custom value | 1080p |
| Video Bitrate | 1 / 2 / 4 / 8 / 16 / 32 Mbps, or a Custom value | 8 Mbps |
| Frame Rate | 30 / 60 / 90 / 120 / 144 fps, or a Custom value | 60 fps |
| Video Buffer | Buffer in milliseconds; higher values reduce stutter but add latency (0 = disabled) | 0 |

### Input & Window

The **Input** section of this segment:

| Option | Description | Default |
|--------|-------------|---------|
| Keyboard Mode | SDK (default), UHID (virtual HID) or AOA (USB only). UHID and AOA simulate a physical keyboard, so configure the keyboard layout on the device first. AOA is not selectable on Windows | SDK |
| Mouse Mode | SDK (default), UHID (virtual HID) or AOA (USB only). UHID and AOA simulate a physical mouse; AOA only works over USB | SDK |
| Shortcut Modifier | Modifier key for scrcpy shortcuts: Default (Left Alt + Left Super), Left/Right Ctrl, Left/Right Alt, Left/Right Super | Default |

The **Window Behavior** section of this segment is described in [Window Settings](#window-settings).

### Virtual Display

The **Display & camera** segment contains the virtual display options:

| Option | Description | Default |
|--------|-------------|---------|
| Virtual Display | Create a separate Android display instead of mirroring the main screen. Requires the video stream to be enabled | Off |
| Resolution and Density | Format `1920x1080` or `1920x1080/420`; empty uses the main display size and density | Empty |
| Start App (package) | Package name started on launch; prefix with `?` to match by app name (e.g. `?firefox`) | Empty |
| Display ID | Device display id to mirror; empty means the main display (0). "Read from Device" lists the ids of a connected device | Empty |

---

## Recording

### Basic Recording

1. Click the record button on the device card while mirroring
2. Click again to stop recording
3. Videos are saved to the Downloads folder unless a Save Path is set

The record button only affects the current session; it does not change the Auto Record setting.

### Recording Settings

In "Display" → "Recording":

| Option | Description | Default |
|--------|-------------|---------|
| Auto Record | Automatically start recording when connecting | Off |
| Recording Format | MKV (crash-safe, default) or MP4 (widest compatibility). MKV stays playable if scrcpy is killed unexpectedly; MP4 may be left without an index | MKV |
| Recording Orientation | Rotate the recorded video clockwise: 0° / 90° / 180° / 270°. 0 keeps the device orientation | 0° |
| No Mirror Window | Record without opening a window. Only applied while recording; ignored for normal mirroring | Off |
| Record Audio | Record audio along with video (keeps the audio stream on) | Off |
| Save Path | Custom save location; click Browse to pick a folder. Empty = Downloads folder | Empty |
| Recording Time Limit | Duration limit in seconds; empty or 0 = no limit | 0 |

### Recording Formats

- Containers: MKV (default) and MP4
- Video codec and audio codec follow the [Encoding Settings](#encoding-settings)
- If the save path ends with a different container extension, the file is renamed to match the selected format
- If a recording is interrupted, MKV files remain playable; for MP4, iScrcpy tries to repair a truncated file when recording stops (saved as `*_fixed.mp4`)

---

## Window Settings

Window options are split between two segments of the Display page.

**Window Behavior** (Display → Input & window)

| Option | Description |
|--------|-------------|
| Always on Top | Keep mirroring window on top |
| Fullscreen | Start in fullscreen mode |
| Stay Awake | Keep device screen on during mirroring |
| Turn Screen Off | Turn the device screen off as soon as mirroring starts (the mirror keeps running) |
| Power Off Screen on Close | Power the device screen off when scrcpy exits |

**Window Settings** (Display → Display & camera)

| Option | Description |
|--------|-------------|
| Borderless Mode | Hide window title bar and borders |
| Disable Screensaver | Prevent system sleep and screensaver during mirroring |

---

## Camera Mirroring

### Start Camera Mirroring

- Device card → Camera button: opens (or closes) an independent camera window for that device, using the camera settings below. The camera window follows the audio preference
- Display → Display & camera → Enable Camera Mirror: mirror the camera instead of the screen when you click "Start Mirroring"

### Camera Settings

In "Display" → "Display & camera":

| Option | Description | Default |
|--------|-------------|---------|
| Target Device | Connected device used by "Read from Device" | First connected device |
| Enable Camera Mirror | Mirror the camera instead of the screen | Off |
| Camera ID | Camera id reported by the device; empty lets scrcpy pick the first camera. "Read from Device" lists the ids of the target device | Empty |
| Camera Resolution | 640x480 (VGA), 1280x720 (720p), 1920x1080 (1080p), 2560x1440 (2K), 3840x2160 (4K) | 1920x1080 |
| Camera Facing | Auto (first camera), Front, Back or External | Auto |
| Camera Frame Rate | 15 / 24 / 30 / 60 / 90 / 120 fps | 30 |

---

## Encoding Settings

Go to the "Encoding" tab for advanced encoding options:

### Video Codec

| Codec | Description |
|-------|-------------|
| H.264 (AVC) | Default, best compatibility |
| H.265 (HEVC) | Higher compression, requires device support |
| AV1 | Latest codec, requires device support |
| VP8 / VP9 | Require device support |

### Video Encoder

"Default (System)" lets scrcpy pick the encoder. The list of encoders is read from the connected device when you open the dropdown; hardware encoders are marked as recommended. Without a connected device the list shows "No device connected — click to retry".

### Audio Codec

| Codec | Description |
|-------|-------------|
| Opus | Default, recommended |
| AAC | Better compatibility |
| RAW | Uncompressed audio |

### Ignore Video Encoder Constraints

Skip the encoder capability checks. Useful if scrcpy displays at a lower resolution than requested.

### Hardware Decoding

Enabled by default: the video is decoded with the computer GPU, which lowers CPU usage. Turn it off on the Encoding page to force software decoding if the picture is corrupted or the GPU is unsupported.

### Bitrate Mode

Shown as not supported: the bundled scrcpy 5.x has no CBR/VBR command-line switch. The field is kept for settings compatibility only and does not affect launches.

---

## Server Settings

Go to the "Server" tab:

### Scrcpy / ADB

Paths of the scrcpy and adb executables. The bundled binaries are used by default; click Browse to use a custom build. The scrcpy and adb versions are shown below.

### Tunnel Mode

- **Reverse Tunnel (default)**: Connect via `adb reverse`
- **Forward Tunnel**: Connect via `adb forward`

### Auto Cleanup

When enabled, automatically clean up scrcpy server processes when disconnecting.

### Logging

- **Scrcpy Log Level**: Verbose, Debug, Info (default), Warning or Error. The scrcpy output is visible on the Logs page
- **Print Frame Rate**: log the current frame rate to the scrcpy output

### Software Updates

- **Download mirror**: Automatic (direct, then mirror), Direct connection only, or Always via gh-proxy.com. Automatic tries GitHub first and falls back to the gh-proxy.com mirror; choose the mirror if GitHub is unreachable from your network (e.g. mainland China)
- To check for updates, go to the About page and click "Check Now". The dialog shows the current and latest versions and the release notes; the Download button shows the download progress, and a notice is displayed when the installer was fetched through the gh-proxy.com mirror. Once downloaded, click "Install Now" or "Later"

---

## FAQ

### Q: Device not responding?

1. Check if the USB cable supports data transfer
2. Confirm USB debugging is enabled on the device
3. Try reconnecting the USB cable
4. Check if correct ADB drivers are installed

### Q: Mirroring is laggy?

1. Lower the max resolution
2. Reduce video bitrate
3. Lower the frame rate limit
4. Try using WiFi 5GHz network

### Q: No sound?

1. Check that Enable Audio is on in "Display" → "Video & audio"
2. With the Playback source, enable "Keep Playing on Device" if you want the phone to keep playing
3. Check computer volume settings, and that the device card is not muted
4. Some devices may not support audio transmission (Android 11+ is required for Output)

### Q: Recording file corrupted?

1. Use the record button to end normally
2. Prefer MKV (default): it survives an unexpected kill
3. Avoid force disconnecting during recording
4. iScrcpy will automatically try to repair a truncated MP4 file

### Q: UHID / AOA keyboard does not type?

1. UHID and AOA simulate a physical keyboard: configure the keyboard layout on the device first
2. AOA only works over USB and is not selectable on Windows
3. Otherwise use the default SDK mode

### Q: Update check fails?

Set "Download mirror" to "Always via gh-proxy.com" in "Server" → "Software updates", then retry "Check Now" on the About page.

### Q: How to exit fullscreen?

Press `MOD+f` hotkey, or restart mirroring without fullscreen option.

---

## Hotkeys

`MOD` is the shortcut modifier: Left Alt or Left Super by default, changeable in "Display" → "Input & window" → "Shortcut Modifier".

| Hotkey | Function |
|--------|----------|
| `MOD+f` | Switch fullscreen mode |
| `MOD+Left/Right` | Rotate display left / right |
| `MOD+g` | Resize window to 1:1 (pixel-perfect) |
| `MOD+w` | Remove black borders |
| `MOD+r` | Rotate device screen |
| `MOD+o` / `MOD+Shift+o` | Turn device screen off (keep mirroring) / on |
| `MOD+h` / `MOD+b` / `MOD+p` | HOME / BACK / POWER |
| `MOD+Up/Down` | Volume up / down |
| `MOD+i` | Enable / disable the FPS counter |
| `Ctrl+Click+Drag` | Pinch-to-zoom / rotate |
| Right-click / middle-click | BACK (turns the screen on if off) / HOME |
| Drag & drop an APK onto the window | Install the APK |

---

## Support

- GitHub: [https://github.com/JochenYang/iScrcpy](https://github.com/JochenYang/iScrcpy)
- Issue reporting: Please submit via GitHub Issues

---

## License

Licensed under the Apache License, Version 2.0
