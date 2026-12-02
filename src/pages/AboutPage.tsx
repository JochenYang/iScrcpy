import { useTranslation } from "react-i18next";
import { electronAPI } from "../utils/electron";
import UpdateDialog from "../components/UpdateDialog";
import { Github, ExternalLink, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/motion/button/base";

interface VersionInfo {
  appVersion: string;
  scrcpyVersion: string;
  adbVersion: string;
}

export default function AboutPage() {
  const { t } = useTranslation();
  const [versions, setVersions] = useState<VersionInfo>({
    appVersion: "...",
    scrcpyVersion: "...",
    adbVersion: "...",
  });
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  // The update dialog grows out of the check button.
  const checkUpdateRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Get app version from package.json
    electronAPI.getAppVersion().then((result) => {
      if (result.version) {
        setVersions((prev) => ({ ...prev, appVersion: result.version }));
      }
    });

    // Get scrcpy version
    electronAPI.getVersion().then((result) => {
      if (result.success && result.version) {
        setVersions((prev) => ({ ...prev, scrcpyVersion: result.version! }));
      }
    });

    // Get ADB version
    electronAPI.getAdbVersion().then((result) => {
      if (result.success && result.version) {
        setVersions((prev) => ({ ...prev, adbVersion: result.version! }));
      }
    });
  }, []);

  const openExternal = (url: string) => {
    electronAPI.openExternal(url);
  };

  return (
    <div className="flex flex-col gap-8 p-8">
      {/* App Header */}
      <header className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <svg
            width="40"
            height="40"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="8"
              y="12"
              width="48"
              height="36"
              rx="4"
              stroke="currentColor"
              strokeWidth="2"
            />
            <circle
              cx="32"
              cy="30"
              r="8"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M20 52h24M26 58h12"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <h1 className="text-2xl font-semibold">iScrcpy</h1>
        <p className="text-sm text-muted-foreground">
          {t("about.versionBy", { version: versions.appVersion })}
        </p>
        <p className="text-sm text-muted-foreground">{t("about.description")}</p>
      </header>

      {/* Info Card - Version & Links combined */}
      <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        {/* Version Info */}
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-medium">{t("about.version")}</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1 rounded-xl bg-muted/40 px-4 py-3">
              <span className="text-xs text-muted-foreground">Scrcpy</span>
              <span className="text-sm font-medium">{versions.scrcpyVersion}</span>
            </div>
            <div className="flex flex-col gap-1 rounded-xl bg-muted/40 px-4 py-3">
              <span className="text-xs text-muted-foreground">ADB</span>
              <span className="text-sm font-medium">{versions.adbVersion}</span>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Links */}
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-medium">{t("about.links")}</h2>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => openExternal("https://github.com/JochenYang/iScrcpy")}
            >
              <Github size={16} />
              iScrcpy
              <ExternalLink size={14} className="text-muted-foreground" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => openExternal("https://github.com/Genymobile/scrcpy")}
            >
              <Github size={16} />
              scrcpy
              <ExternalLink size={14} className="text-muted-foreground" />
            </Button>
          </div>
        </div>

        {/* Update Check Button */}
        <div className="border-t border-border" />
        <Button
          ref={checkUpdateRef}
          variant="outline"
          className="w-full"
          onClick={() => setShowUpdateDialog(true)}
        >
          <RefreshCw size={16} />
          {t("settings.update.checkNow")}
        </Button>
      </section>

      {/* Update Dialog: kept mounted while closed so the fold back into the check
          button can play; `open` drives the check and the panel. */}
      <UpdateDialog
        open={showUpdateDialog}
        onClose={() => setShowUpdateDialog(false)}
        sourceRef={checkUpdateRef}
      />
    </div>
  );
}
