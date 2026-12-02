import { useState, useEffect, useRef, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/motion/button/base";
import { DownloadButton } from "@/components/motion/download-button";
import { MorphingModal } from "@/components/motion/morphing-modal";
import { StatusIcon } from "@/components/motion/status-icon";
import { ReleaseNotes } from "@/components/ReleaseNotes";
import { useSoundSettings } from "@/lib/sound";
import { electronAPI } from "../utils/electron";

interface UpdateDialogProps {
  /** Mounted for the life of the page so the fold back into the check button can play. */
  open: boolean;
  onClose: () => void;
  /** The "check for updates" button, which the dialog grows out of and folds back into. */
  sourceRef?: RefObject<HTMLElement | null>;
}

interface UpdateInfo {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion?: string;
  releaseNotes?: string | Record<string, string>;
  downloadUrl?: string;
  publishedAt?: string;
}

export default function UpdateDialog({ open, onClose, sourceRef }: UpdateDialogProps) {
  const { t, i18n } = useTranslation();
  // A lone action should not stretch edge to edge; pairs split the row evenly.
  const actionClass = (buttonCount: number) =>
    buttonCount === 1 ? "ml-auto h-10 min-w-32 flex-none" : "flex-1 h-10";
  const [checking, setChecking] = useState(true);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [downloadPath, setDownloadPath] = useState<string | null>(null);
  // Set when the asset came through the gh-proxy.com mirror, so the user knows why.
  const [viaProxy, setViaProxy] = useState(false);
  const [installReady, setInstallReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The download button owns its progress fill; the IPC listener feeds it here.
  const reportProgress = useRef<((progress: number) => void) | null>(null);
  const soundEnabled = useSoundSettings().enabled;

  // Every opening is a fresh check. Resolved during render so the panel's first frame
  // already carries the checking content: the morph measures that box, and an empty
  // panel would start the fold from the wrong size.
  const [openedFor, setOpenedFor] = useState(open);
  if (openedFor !== open) {
    setOpenedFor(open);
    if (open) {
      setChecking(true);
      setUpdateInfo(null);
      setDownloadPath(null);
      setViaProxy(false);
      setInstallReady(false);
      setError(null);
    }
  }

  const getLocalizedReleaseNotes = (releaseNotes?: string | Record<string, string>): string => {
    if (!releaseNotes) return "";
    if (typeof releaseNotes === "string") return releaseNotes;
    const currentLang = i18n.language;
    return releaseNotes[currentLang] || releaseNotes["en-US"] || Object.values(releaseNotes)[0] || "";
  };

  useEffect(() => {
    if (!open) return;
    checkForUpdates();

    // Listen for download progress. The IPC sends 0-100; DownloadButton wants 0-1.
    const handleProgress = (_event: Event, progress: number) => {
      reportProgress.current?.(progress / 100);
    };
    window.electronAPI.onDownloadProgress?.(handleProgress);

    return () => {
      reportProgress.current = null;
      window.electronAPI.removeDownloadProgressListener?.();
    };
  }, [open]);

  // Let the button fold into its check before the install action takes its place.
  useEffect(() => {
    if (!downloadPath) {
      setInstallReady(false);
      return;
    }
    const id = setTimeout(() => setInstallReady(true), 1400);
    return () => clearTimeout(id);
  }, [downloadPath]);

  const checkForUpdates = async () => {
    setChecking(true);
    setError(null);
    const startedAt = Date.now();
    try {
      const result = await electronAPI.checkForUpdates();
      if (result.success) {
        setUpdateInfo({
          updateAvailable: result.updateAvailable,
          currentVersion: result.currentVersion,
          latestVersion: result.latestVersion,
          releaseNotes: result.releaseNotes,
          downloadUrl: result.downloadUrl,
          publishedAt: result.publishedAt,
        });
      } else {
        setError(result.error || t("settings.update.checkFailed"));
      }
    } catch (err) {
      setError(t("settings.update.checkFailed"));
    } finally {
      // Keep the spinner visible long enough to register; a sub-100 ms flash reads as
      // "nothing happened" even though the request did run.
      const remaining = 600 - (Date.now() - startedAt);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      setChecking(false);
    }
  };

  const handleDownload = (report: (progress: number) => void) =>
    new Promise<void>((resolve, reject) => {
      if (!updateInfo?.downloadUrl) {
        reject(new Error("No download URL"));
        return;
      }

      reportProgress.current = report;
      void (async () => {
        try {
          const result = await electronAPI.downloadUpdate(updateInfo.downloadUrl!);
          if (result.success && result.downloadPath) {
            setDownloadPath(result.downloadPath);
            setViaProxy(Boolean(result.viaProxy));
            resolve();
          } else {
            setError(result.error || t("settings.update.downloadFailed"));
            reject(new Error("download failed"));
          }
        } catch (err) {
          setError(t("settings.update.downloadFailed"));
          reject(err);
        } finally {
          reportProgress.current = null;
        }
      })();
    });

  const handleInstall = async () => {
    if (!downloadPath) return;

    try {
      const result = await electronAPI.installUpdate(downloadPath);
      if (!result.success) {
        setError(result.error || t("settings.update.installFailed"));
      }
    } catch (err) {
      setError(t("settings.update.installFailed"));
    }
  };

  const handleOpenRelease = () => {
    const releaseUrl = "https://github.com/JochenYang/iScrcpy/releases";
    electronAPI.openExternal(releaseUrl);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString();
  };

  return (
    <MorphingModal
      viewId={open ? "update" : null}
      onClose={onClose}
      placement="center"
      ariaLabel={t("settings.update.title")}
      labels={{ close: t("common.close") }}
      className="max-w-md"
      sourceRef={sourceRef}
    >
      <div className="flex flex-col">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-medium text-foreground">
            {t("settings.update.title")}
          </h2>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06]"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        {checking ? (
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <StatusIcon status="syncing" size={20} decorative />
            <span>{t("settings.update.checking")}</span>
          </div>
        ) : error ? (
          <>
            <p className="text-sm text-destructive">{error}</p>
            <div className="mt-5 flex gap-2">
              <Button
                variant="primary"
                className={actionClass(1)}
                onClick={checkForUpdates}
              >
                {t("settings.update.retry")}
              </Button>
            </div>
          </>
        ) : updateInfo?.updateAvailable ? (
          <>
            <h2 className="text-xl font-medium tracking-tight text-foreground">
              v{updateInfo.latestVersion}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("settings.update.currentVersion")} v{updateInfo.currentVersion}
              {updateInfo.publishedAt
                ? ` · ${t("settings.update.publishedAt")} ${formatDate(updateInfo.publishedAt)}`
                : ""}
            </p>

            {updateInfo.releaseNotes ? (
              <>
                <hr className="my-4 border-border" />
                <ReleaseNotes markdown={getLocalizedReleaseNotes(updateInfo.releaseNotes)} />
              </>
            ) : null}

            {downloadPath ? (
              <div className="mt-4 flex flex-col gap-1 text-sm text-success">
                <span className="flex items-center gap-2">
                  <CheckCircle size={16} aria-hidden="true" />
                  {t("settings.update.downloadComplete")}
                </span>
                {viaProxy ? (
                  <span className="text-xs text-muted-foreground">
                    {t("settings.update.viaProxy")}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="mt-5 flex gap-2">
              <Button
                variant="secondary"
                className={actionClass(2)}
                onClick={onClose}
              >
                {t("settings.update.later")}
              </Button>
              {downloadPath && installReady ? (
                <Button
                  variant="primary"
                  className={actionClass(2)}
                  onClick={handleInstall}
                >
                  {t("settings.update.installNow")}
                </Button>
              ) : (
                <DownloadButton
                  onDownload={handleDownload}
                  disabled={!updateInfo.downloadUrl}
                  sound={soundEnabled}
                  labels={{
                    download: t("settings.update.downloadAction"),
                    downloading: t("settings.update.downloadingAction"),
                    downloaded: t("settings.update.downloaded"),
                    progress: t("settings.update.downloadProgress"),
                  }}
                />
              )}
            </div>

            {updateInfo.downloadUrl ? (
              <button
                type="button"
                onClick={handleOpenRelease}
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ExternalLink size={12} aria-hidden="true" />
                {t("settings.update.visitRelease")}
              </button>
            ) : null}
          </>
        ) : updateInfo ? (
          <>
            <h2 className="text-xl font-medium tracking-tight text-foreground">
              {t("settings.update.latest")}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("settings.update.currentVersion")} v{updateInfo.currentVersion}
            </p>
            <div className="mt-5 flex gap-2">
              <Button
                variant="primary"
                className={actionClass(1)}
                onClick={onClose}
              >
                {t("settings.update.gotIt")}
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </MorphingModal>
  );
}
