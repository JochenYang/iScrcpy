"use client";

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  AnimatedToastStack,
  useAnimatedToastStack,
  type ToastInput,
  type ToastStatus,
} from "@/components/motion/animated-toast-stack";
import { useSound, useSoundSettings } from "@/lib/sound";
import { errorSound, notifySound, successSound, warningSound } from "@/lib/sounds";

type ToastSound = "notify" | "success" | "error" | "warning";

/**
 * The beUI stack has no `warning` status (utils/toast maps it to `neutral`), so the
 * original type rides along as `sound` to pick the right chime.
 */
export type BusToast = ToastInput & { sound?: ToastSound };

/**
 * Toast bus. `utils/toast.ts` is a plain module (no React), so it hands toasts
 * to the mounted host through this module-level set instead of a DOM append.
 * A toast emitted before ToastHost mounts is dropped.
 */
type ToastEvent = { kind: "show"; toast: BusToast } | { kind: "clear" };

const listeners = new Set<(event: ToastEvent) => void>();

export function emitToast(toast: BusToast): void {
  listeners.forEach((listener) => listener({ kind: "show", toast }));
}

/** Drops every toast on screen; backs `dismissToast()` in utils/toast. */
export function clearAllToasts(): void {
  listeners.forEach((listener) => listener({ kind: "clear" }));
}

function playToastSound(
  status: ToastSound | ToastStatus | undefined,
  play: Record<ToastSound, () => void>,
): void {
  if (status === "success") play.success();
  else if (status === "error") play.error();
  else if (status === "warning") play.warning();
  else play.notify();
}

export function ToastHost() {
  const { t } = useTranslation();
  const { enabled } = useSoundSettings();
  const playNotify = useSound(notifySound, { enabled });
  const playSuccess = useSound(successSound, { enabled });
  const playError = useSound(errorSound, { enabled });
  const playWarning = useSound(warningSound, { enabled });
  // Three matches the old single-toast pace without letting a burst pile up.
  const { toasts, showToast, dismissToast, clearToasts, pause, resume } =
    useAnimatedToastStack({ limit: 3 });
  // A batch of toasts can land in one tick; only the first of the burst sounds.
  const lastSoundAt = useRef(Number.NEGATIVE_INFINITY);

  useEffect(() => {
    const listener = (event: ToastEvent) => {
      if (event.kind === "clear") {
        clearToasts();
        return;
      }
      const now = performance.now();
      if (now - lastSoundAt.current >= 50) {
        lastSoundAt.current = now;
        playToastSound(event.toast.sound ?? event.toast.status, {
          notify: playNotify,
          success: playSuccess,
          error: playError,
          warning: playWarning,
        });
      }
      showToast(event.toast);
    };
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, [showToast, clearToasts, playNotify, playSuccess, playError, playWarning]);

  return (
    <AnimatedToastStack
      toasts={toasts}
      onDismiss={dismissToast}
      onPause={pause}
      onResume={resume}
      fixed
      position="top-center"
      labels={{
        dismiss: t("toast.dismiss"),
        region: t("toast.region"),
        // The stack interpolates `{count}` itself; keep this a template string.
        more: t("toast.more"),
      }}
    />
  );
}
