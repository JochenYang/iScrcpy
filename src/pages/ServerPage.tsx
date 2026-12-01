import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { electronAPI } from "../utils/electron";
import { showSuccess } from "../utils/toast";
import { Folder, Network, Info, FileCode } from "lucide-react";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { Loader } from "@/components/motion/loader";
import { TextMorph } from "@/components/motion/text-morph";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/motion/select";
import { Switch } from "@/components/motion/switch";

interface ServerSettings {
  tunnelMode: string;
  cleanup: boolean;
  scrcpyPath?: string;
  adbPath?: string;
  updateMirror?: "auto" | "direct" | "proxy";
}

interface VersionInfo {
  scrcpy: string;
  adb: string;
  server: boolean;
}

type Verbosity = "verbose" | "debug" | "info" | "warn" | "error";

export default function ServerPage() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<ServerSettings>({
    tunnelMode: "reverse",
    cleanup: true,
    updateMirror: "auto",
    scrcpyPath: "",
    adbPath: "",
  });
  // These are scrcpy launch flags, so they live in the display settings slice
  // (buildScrcpyArgs reads display) but are edited here next to the log level.
  const [logSettings, setLogSettings] = useState<{
    verbosity: Verbosity;
    printFps: boolean;
  }>({ verbosity: "info", printFps: false });
  const [versions, setVersions] = useState<VersionInfo>({
    scrcpy: "",
    adb: "",
    server: false,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [versionsLoading, setVersionsLoading] = useState(true);
  // Only one Select panel may be open at a time: panels sit absolutely inside
  // their field, so two open panels would paint over each other.
  const [openSelect, setOpenSelect] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
    loadVersionInfo();
  }, []);

  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const loadSettings = async () => {
    const result = await electronAPI.loadSettings();
    if (result.server) {
      setSettings((prev) => ({ ...prev, ...result.server }));
    }
    if (result.display) {
      setLogSettings({
        verbosity: result.display.verbosity ?? "info",
        printFps: Boolean(result.display.printFps),
      });
    }
  };

  const loadVersionInfo = async () => {
    try {
      const [scrcpy, adb] = await Promise.all([
        electronAPI.getVersion(),
        electronAPI.getAdbVersion(),
      ]);
      setVersions({
        scrcpy: scrcpy.success ? scrcpy.version || "" : "",
        adb: adb.success ? adb.version || "" : "",
        server: true,
      });
    } finally {
      setVersionsLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    // Log flags are scrcpy argv flags owned by the display settings slice.
    await electronAPI.saveSettings({
      server: settings,
      display: {
        verbosity: logSettings.verbosity,
        printFps: logSettings.printFps,
      },
    });
    showSuccess(t("server.saved"));
    setSaving(false);
    setSaved(true);
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1500);
  };

  const selectScrcpyPath = async () => {
    const result = await electronAPI.selectFile({
      title: "Select Scrcpy Executable",
      filters: [{ name: "Executable", extensions: ["exe"] }, { name: "All Files", extensions: ["*"] }],
    });
    if (result.success && result.path) {
      setSettings({ ...settings, scrcpyPath: result.path });
      await electronAPI.setScrcpyPath(result.path);
    }
  };

  const selectAdbPath = async () => {
    const result = await electronAPI.selectFile({
      title: "Select ADB Executable",
      filters: [{ name: "Executable", extensions: ["exe"] }, { name: "All Files", extensions: ["*"] }],
    });
    if (result.success && result.path) {
      setSettings({ ...settings, adbPath: result.path });
      await electronAPI.setAdbPath(result.path);
    }
  };

  const displayScrcpyPath =
    settings.scrcpyPath ||
    t("server.defaultPath", { path: "app/scrcpy.exe" });
  const displayAdbPath =
    settings.adbPath || t("server.defaultPath", { path: "app/adb.exe" });

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t("server.title")}</h1>
        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            <TextMorph>{saved ? t("server.saved") : t("server.save")}</TextMorph>
          </Button>
        </div>
      </div>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <FileCode size={18} className="text-primary" />
          {t("server.binaries")}
          {versionsLoading && (
            <Loader size={14} className="text-muted-foreground" />
          )}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileCode size={14} />
            Scrcpy
          </label>
          <div className="flex items-center gap-2">
            <Input
              className="flex-1"
              value={displayScrcpyPath}
              readOnly
              aria-label="Scrcpy"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={selectScrcpyPath}
              aria-label={t("server.browse")}
            >
              <Folder size={14} />
              {t("server.browse")}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <Folder size={14} />
            ADB
          </label>
          <div className="flex items-center gap-2">
            <Input
              className="flex-1"
              value={displayAdbPath}
              readOnly
              aria-label="ADB"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={selectAdbPath}
              aria-label={t("server.browse")}
            >
              <Folder size={14} />
              {t("server.browse")}
            </Button>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Network size={18} className="text-primary" />
          {t("server.tunnelMode")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("server.tunnelMode")}</label>
          <Select
            value={settings.tunnelMode}
            onValueChange={(value) =>
              setSettings({ ...settings, tunnelMode: value })
            }
            open={openSelect === "tunnelMode"}
            onOpenChange={(open) => setOpenSelect(open ? "tunnelMode" : null)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="reverse">{t("server.reverse")}</SelectItem>
              <SelectItem value="forward">{t("server.forward")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("server.cleanup")}</span>
            <span className="text-xs text-muted-foreground">{t("server.cleanupDesc")}</span>
          </span>
          <Switch
            checked={settings.cleanup}
            onCheckedChange={(checked) =>
              setSettings({ ...settings, cleanup: checked })
            }
            ariaLabel={t("server.cleanup")}
          />
        </label>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <FileCode size={18} className="text-primary" />
          {t("server.logSection")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("server.verbosity.label")}</label>
          <Select
            value={logSettings.verbosity}
            onValueChange={(value) =>
              setLogSettings({
                ...logSettings,
                verbosity: value as Verbosity,
              })
            }
            open={openSelect === "verbosity"}
            onOpenChange={(open) => setOpenSelect(open ? "verbosity" : null)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="verbose">{t("server.verbosity.verbose")}</SelectItem>
              <SelectItem value="debug">{t("server.verbosity.debug")}</SelectItem>
              <SelectItem value="info">{t("server.verbosity.info")}</SelectItem>
              <SelectItem value="warn">{t("server.verbosity.warn")}</SelectItem>
              <SelectItem value="error">{t("server.verbosity.error")}</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("server.verbosity.desc")}</p>
        </div>

        <label className="flex items-center justify-between gap-6">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t("server.printFps")}</span>
            <span className="text-xs text-muted-foreground">{t("server.printFpsDesc")}</span>
          </span>
          <Switch
            checked={logSettings.printFps}
            onCheckedChange={(checked) =>
              setLogSettings({ ...logSettings, printFps: checked })
            }
            ariaLabel={t("server.printFps")}
          />
        </label>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Info size={18} className="text-primary" />
          {t("about.version")}
        </h2>

        <div className="flex flex-col gap-2 text-sm">
          {versions.scrcpy && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">{t("about.scrcpyVersion")}</span>
              <span className="font-medium">{versions.scrcpy}</span>
            </div>
          )}
          {versions.adb && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">{t("about.adbVersion")}</span>
              <span className="font-medium">{versions.adb}</span>
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Info size={18} className="text-primary" />
          {t("server.updateSection")}
        </h2>

        <div className="flex flex-col gap-2">
          <label className="text-sm text-muted-foreground">{t("server.updateMirror.label")}</label>
          <Select
            value={settings.updateMirror ?? "auto"}
            onValueChange={(value) =>
              setSettings({ ...settings, updateMirror: value as "auto" | "direct" | "proxy" })
            }
            open={openSelect === "updateMirror"}
            onOpenChange={(open) => setOpenSelect(open ? "updateMirror" : null)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">{t("server.updateMirror.auto")}</SelectItem>
              <SelectItem value="direct">{t("server.updateMirror.direct")}</SelectItem>
              <SelectItem value="proxy">{t("server.updateMirror.proxy")}</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{t("server.updateMirror.desc")}</p>
        </div>
      </section>
    </div>
  );
}
