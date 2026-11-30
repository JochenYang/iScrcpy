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
}

export default function CloseConfirmDialog({
  open,
  onClose,
  onMinimizeToTray,
  onQuit,
  isQuitting = false,
}: CloseConfirmDialogProps) {
  const { t } = useTranslation();

  return (
    <MorphingModal
      viewId={open ? "close-confirm" : null}
      onClose={onClose}
      placement="center"
      ariaLabel={t("settings.closeConfirm.title")}
      labels={{ close: t("common.close") }}
      className="max-w-md"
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
