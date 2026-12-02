import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/motion/button/base";
import { Loader } from "@/components/motion/loader";
import { MorphingModal } from "@/components/motion/morphing-modal";

interface CloseConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onMinimizeToTray: () => void;
  onQuit: () => Promise<void>;
  isQuitting?: boolean;
  /** The window's close button, which the dialog grows out of and folds back into. */
  sourceRef?: RefObject<HTMLElement | null>;
}

export default function CloseConfirmDialog({
  open,
  onClose,
  onMinimizeToTray,
  onQuit,
  isQuitting = false,
  sourceRef,
}: CloseConfirmDialogProps) {
  const { t } = useTranslation();
  // Alt+F4 and the window's close command open this with nothing focused. The trap
  // then has no opener to return to, so focus would be stranded on <body>; hand it to
  // the close button instead, which is where the dialog folds back to. Recorded in a
  // layout effect: the trap's own (passive, child-first) effect moves focus into the
  // panel before any passive effect here could read it.
  const stranded = useRef(false);
  useLayoutEffect(() => {
    if (open) {
      stranded.current = document.activeElement === null || document.activeElement === document.body;
    }
  }, [open]);
  useEffect(() => {
    if (!open && stranded.current) sourceRef?.current?.focus({ preventScroll: true });
  }, [open, sourceRef]);

  return (
    <MorphingModal
      viewId={open ? "close-confirm" : null}
      onClose={onClose}
      placement="center"
      ariaLabel={t("settings.closeConfirm.title")}
      labels={{ close: t("common.close") }}
      className="max-w-md"
      sourceRef={sourceRef}
    >
      <div className="flex flex-col">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium text-foreground">
            {t("settings.closeConfirm.title")}
          </h2>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={onClose}
            disabled={isQuitting}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] disabled:pointer-events-none disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground">
          {isQuitting
            ? t("settings.closeConfirm.terminatingDesc")
            : t("settings.closeConfirm.detail")}
        </p>

        <div className="mt-5 flex gap-2">
          <Button
            variant="secondary"
            className="flex-1 h-10"
            onClick={onMinimizeToTray}
            disabled={isQuitting}
          >
            {t("settings.closeConfirm.minimizeToTray")}
          </Button>
          <Button
            variant="primary"
            className="flex-1 h-10 bg-danger-solid text-white hover:bg-danger-solid/90"
            onClick={onQuit}
            disabled={isQuitting}
          >
            {isQuitting ? (
              <Loader
                size={16}
                className="text-current"
                label={t("settings.closeConfirm.terminating")}
              />
            ) : null}
            {t("settings.closeConfirm.quit")}
          </Button>
        </div>
      </div>
    </MorphingModal>
  );
}
