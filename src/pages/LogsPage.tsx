import { useState, useEffect, useRef, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { electronAPI } from "../utils/electron";
import { showError, showSuccess, showToast } from "../utils/toast";
import {
  ScrollText,
  AlertTriangle,
  MinusCircle,
  Info,
  Bug,
  Folder,
  Trash2,
  FileArchive,
  Check,
} from "lucide-react";
import { Button } from "@/components/motion/button/base";
import { MorphingModal } from "@/components/motion/morphing-modal";
import { cn } from "@/lib/utils";

type LogLevelType = "error" | "warn" | "info" | "debug";

const logLevels: { value: LogLevelType; color: string; icon: typeof AlertTriangle }[] = [
  { value: "error", color: "text-destructive", icon: AlertTriangle },
  { value: "warn", color: "text-warning", icon: MinusCircle },
  { value: "info", color: "text-primary", icon: Info },
  { value: "debug", color: "text-muted-foreground", icon: Bug },
];

export default function LogsPage() {
  const { t } = useTranslation();
  const [logLevel, setLogLevel] = useState<LogLevelType>("info");
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [logStats, setLogStats] = useState<{ count: number; size: string }>({ count: 0, size: "0 KB" });
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([]);
  // The confirm dialog grows out of the clear-logs button.
  const clearLogsRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    loadLogLevel();
    loadLogStats();
  }, []);

  const loadLogLevel = async () => {
    const result = await electronAPI.getLogLevel();
    if (result.level) {
      setLogLevel(result.level as LogLevelType);
    }
  };

  const loadLogStats = async () => {
    try {
      const stats = await electronAPI.getLogStats();
      setLogStats(stats);
    } catch (e) {
      console.error("Failed to load log stats:", e);
    }
  };

  const handleLogLevelChange = async (level: LogLevelType) => {
    setSaving(true);
    setLogLevel(level);
    await electronAPI.setLogLevel(level);
    showToast(t("settings.saved"));
    setSaving(false);
  };

  // beUI confirm instead of window.confirm: the native box is a white system dialog in a
  // dark app and blocks the renderer.
  const handleClearLogs = () => setConfirmClear(true);

  const doClearLogs = async () => {
    setConfirmClear(false);
    setClearing(true);
    const result = await electronAPI.clearLogs();
    if (result.success) {
      showSuccess(t("settings.logsCleared", { count: result.count }));
      await loadLogStats();
    } else {
      showError(result.error || t("settings.clearLogsFailed"));
    }
    setClearing(false);
  };

  // Radios are a single tab stop per group: arrows move the selection and focus.
  const handleRadioKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    if (saving) return;

    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      next = (index + 1) % logLevels.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + logLevels.length) % logLevels.length;
    } else if (event.key === "Home") {
      next = 0;
    } else {
      next = logLevels.length - 1;
    }
    radioRefs.current[next]?.focus();
    handleLogLevelChange(logLevels[next].value);
  };

  return (
    <div className="flex flex-col gap-8 p-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{t("settings.title")}</h1>
      </div>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-base font-medium">
            <ScrollText size={18} className="text-primary" />
            {t("settings.logLevel")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("settings.logLevelDesc")}</p>
        </div>

        <div
          role="radiogroup"
          aria-label={t("settings.logLevel")}
          className="flex flex-col gap-1"
        >
          {logLevels.map((level, index) => {
            const selected = logLevel === level.value;
            const label = t(
              `settings.log${level.value.charAt(0).toUpperCase() + level.value.slice(1)}`
            );
            return (
              <button
                key={level.value}
                ref={(node) => {
                  radioRefs.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                // No `disabled` while saving: disabling the focused radio drops keyboard
                // focus to <body>; the handler below already guards re-entry.
                aria-busy={saving}
                onClick={() => {
                  if (!saving) handleLogLevelChange(level.value);
                }}
                onKeyDown={(event) => handleRadioKeyDown(event, index)}
                className={cn(
                  "flex w-full items-center justify-between gap-4 rounded-xl px-4 py-3 text-left text-sm transition-colors",
                  "hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60",
                  selected ? "bg-primary/10 text-primary" : "text-foreground"
                )}
              >
                <span className="flex items-center gap-3">
                  <level.icon size={18} className={level.color} />
                  <span className="flex flex-col gap-0.5">
                    <span className="font-medium">{label}</span>
                    <span
                      className={cn(
                        "text-xs",
                        selected ? "text-primary/80" : "text-muted-foreground"
                      )}
                    >
                      {t(
                        `settings.log${level.value.charAt(0).toUpperCase() + level.value.slice(1)}Desc`
                      )}
                    </span>
                  </span>
                </span>
                {selected && <Check size={16} />}
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-base font-medium">
            <FileArchive size={18} className="text-primary" />
            {t("settings.logManagement")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("settings.logManagementDesc")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-muted/50 px-4 py-3">
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Folder size={16} className="text-primary" />
            {t("settings.logFiles")}:
            <span className="font-medium text-foreground">{logStats.count}</span>
          </span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <FileArchive size={16} className="text-primary" />
            {t("settings.logSize")}:
            <span className="font-medium text-foreground">{logStats.size}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => electronAPI.openLogsFolder()}>
            <Folder size={16} />
            {t("about.openLogsFolder")}
          </Button>
          <Button
            ref={clearLogsRef}
            variant="outline"
            onClick={handleClearLogs}
            disabled={clearing || logStats.count === 0}
          >
            <Trash2 size={16} />
            {clearing ? t("settings.clearing") : t("settings.clearLogs")}
          </Button>
        </div>
      </section>

      <MorphingModal
        viewId={confirmClear ? "clear-logs" : null}
        onClose={() => setConfirmClear(false)}
        placement="center"
        ariaLabel={t("settings.clearLogs")}
        labels={{ close: t("common.close") }}
        className="max-w-sm"
        sourceRef={clearLogsRef}
      >
        <div className="flex flex-col">
          <h2 className="mb-3 text-base font-medium text-foreground">{t("settings.clearLogs")}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{t("settings.clearLogsConfirm")}</p>
          <div className="mt-5 flex gap-2">
            <Button variant="secondary" className="h-10 flex-1" onClick={() => setConfirmClear(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="primary"
              className="h-10 flex-1 bg-danger-solid text-white hover:bg-danger-solid/90"
              onClick={doClearLogs}
            >
              {t("settings.clearLogs")}
            </Button>
          </div>
        </div>
      </MorphingModal>
    </div>
  );
}
