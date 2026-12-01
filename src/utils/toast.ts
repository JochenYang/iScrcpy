/**
 * Toast notification utility.
 * Hands toasts to the mounted ToastHost (beUI AnimatedToastStack); this module
 * stays plain TypeScript so non-React callers can keep importing it.
 */

import type { ToastStatus } from "@/components/motion/animated-toast-stack";
import { clearAllToasts, emitToast } from "@/components/ToastHost";

type ToastType = "default" | "success" | "error" | "warning" | "info";

interface ToastOptions {
  type?: ToastType;
  duration?: number;
}

// The stack has no "warning" status; neutral is the closest match.
const STATUS_BY_TYPE: Record<ToastType, ToastStatus> = {
  default: "neutral",
  success: "success",
  error: "error",
  warning: "neutral",
  info: "info",
};

/**
 * Show a toast notification
 * @param message - The message to display
 * @param options - Optional toast configuration
 */
export function showToast(message: string, options: ToastOptions = {}): void {
  // Errors carry scrcpy/adb output that needs reading; give them more time than feedback.
  const { type = "default", duration = type === "error" ? 6000 : 2000 } = options;

  emitToast({
    title: message,
    status: STATUS_BY_TYPE[type],
    duration,
    // The stack has no warning status; carry the type so the host picks the right chime.
    sound: type === "default" || type === "info" ? "notify" : type,
  });
}

/**
 * Show a success toast
 */
export function showSuccess(message: string): void {
  showToast(message, { type: "success" });
}

/**
 * Show an error toast
 */
export function showError(message: string): void {
  showToast(message, { type: "error" });
}

/**
 * Show a warning toast
 */
export function showWarning(message: string): void {
  showToast(message, { type: "warning" });
}

/**
 * Show an info toast
 */
export function showInfo(message: string): void {
  showToast(message, { type: "info" });
}

/**
 * Dismiss every toast currently on screen
 */
export function dismissToast(): void {
  clearAllToasts();
}
