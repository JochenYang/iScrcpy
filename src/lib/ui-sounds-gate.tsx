"use client";

import { useEffect, type ReactNode } from "react";
import { getAudioContext } from "@/lib/audio-context";
import { SoundProvider } from "@/lib/sound";
import { useUiSounds } from "@/lib/ui-sounds";

/**
 * App-wide sound gate. Without a `SoundProvider` every beUI component with
 * `sound={true}` plays at full volume, so this mounts one whose `enabled`
 * follows the persisted title-bar preference (default off).
 */
export function UiSoundsGate({ children }: { children: ReactNode }) {
  const [enabled] = useUiSounds();

  // Chromium keeps an AudioContext suspended until a user gesture touches it. Toasts
  // triggered by IPC (device connected, update found) are not gestures, so the very
  // first sound would silently no-op. Warm the context on the first pointer/key press.
  useEffect(() => {
    if (!enabled) return;
    const warm = () => getAudioContext();
    window.addEventListener("pointerdown", warm, { once: true, passive: true });
    window.addEventListener("keydown", warm, { once: true });
    return () => {
      window.removeEventListener("pointerdown", warm);
      window.removeEventListener("keydown", warm);
    };
  }, [enabled]);

  return <SoundProvider enabled={enabled}>{children}</SoundProvider>;
}
