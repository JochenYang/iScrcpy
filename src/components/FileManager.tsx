import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import {
  AnimatePresence,
  animate,
  type AnimationPlaybackControlsWithThen,
  motion,
  useMotionValue,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowLeft,
  ChevronRight,
  Download,
  File,
  Folder,
  FolderPlus,
  Home,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { electronAPI } from "../utils/electron";
import { showSuccess } from "../utils/toast";
import { Button } from "@/components/motion/button/base";
import { DeleteButton } from "@/components/motion/delete-button";
import { Input } from "@/components/motion/input";
import { Loader } from "@/components/motion/loader";
import { MorphingModal } from "@/components/motion/morphing-modal";
import { Tooltip } from "@/components/motion/tooltip";
import { EASE_OUT, SPRING_MORPH } from "@/lib/ease";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
import { PresenceGate } from "@/lib/presence-gate";
import { useSoundSettings } from "@/lib/sound";
import { cn } from "@/lib/utils";

interface FileEntry {
  name: string;
  path: string;
  type: "file" | "directory";
  size: string;
  modified: number;
}

interface FileManagerProps {
  deviceId: string;
  deviceName: string;
  onClose: () => void;
  /**
   * The folder button on the device card: the panel grows out of it and folds back
   * into it. Read on open and again on close, so the fold follows the live button.
   */
  sourceRef: RefObject<HTMLElement | null>;
}

type ModalView = "create-folder" | null;

// Desktop timing. The panel grows out of the folder button on the product's
// shared-surface spring and folds back on the same one, so opening and closing travel
// the same path with a little give at the end.
const MORPH = SPRING_MORPH;
// The scrim comes up on its own short fade, independent of the panel's travel.
const SCRIM = { duration: 0.25, ease: EASE_OUT } as const;
// Reduced motion, or no button to grow from: the panel itself fades in place.
const FADE = { duration: 0.15, ease: EASE_OUT } as const;
// Directory navigation: a listing slides this far in from its side and the outgoing
// one leaves the opposite way.
const LIST_TRAVEL = 16;

const depth = (path: string) => path.split("/").filter(Boolean).length;

function formatPath(path: string): string {
  // Simplify path for display
  if (path === "/") return "Device Storage";
  if (path.startsWith("/sdcard")) {
    return path.replace("/sdcard", "Storage");
  }
  return path.split("/").pop() || path;
}

function formatModified(modified: number, locale: string): string {
  return new Date(modified).toLocaleDateString(locale);
}

/** One virtual-list row. Memoized: with thousands of files only the visible window
 *  renders, and a selection change must not re-render rows that did not change. */
const ROW_HEIGHT = 40;
const FileRow = memo(function FileRow({
  file,
  selected,
  locale,
  disabled,
  sound,
  onSelect,
  onOpen,
  onDelete,
  labels,
}: {
  file: FileEntry;
  selected: boolean;
  locale: string;
  disabled: boolean;
  sound: boolean;
  onSelect: (file: FileEntry) => void;
  onOpen: (file: FileEntry) => void;
  onDelete: (file: FileEntry) => void;
  labels: { delete: string; confirm: string; cancel: string; deleting: string; deleted: string };
}) {
  return (
    <div
      role="listitem"
      className={cn(
        "flex items-center gap-2 px-6 text-sm hover:bg-muted",
        selected && "bg-primary/10"
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(file)}
        onDoubleClick={() => onOpen(file)}
        aria-current={selected ? "true" : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        {file.type === "directory" ? (
          <Folder size={16} className="shrink-0 text-warning" />
        ) : (
          <File size={16} className="shrink-0 text-muted-foreground" />
        )}
        <span className="flex-1 truncate">{file.name}</span>
        <span className="w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
          {file.type === "file" ? file.size || "-" : "-"}
        </span>
        <Tooltip content={new Date(file.modified).toLocaleString(locale)} side="top">
          <span className="w-24 shrink-0 truncate text-right text-xs text-muted-foreground tabular-nums">
            {formatModified(file.modified, locale)}
          </span>
        </Tooltip>
      </button>
      <DeleteButton onDelete={() => onDelete(file)} disabled={disabled} sound={sound} labels={labels} />
    </div>
  );
});

export default function FileManager({ deviceId, deviceName, onClose, sourceRef }: FileManagerProps) {
  const { t, i18n } = useTranslation();
  const [currentPath, setCurrentPath] = useState("/sdcard");
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  // First load shows a centred spinner; later navigations keep the current list on
  // screen (no unmount/remount flash, scroll position preserved) with a toolbar loader.
  const [hasLoaded, setHasLoaded] = useState(false);
  // The directory whose listing is on screen. The list is keyed by this, not by
  // `currentPath`: the old listing stays until the new one has actually arrived.
  const [loaded, setLoaded] = useState<{ path: string; direction: 1 | -1 } | null>(null);
  // True once the opening morph (or fade) has finished. Until then the list area
  // holds still: a first listing that arrives mid-morph fades in where it is instead
  // of sliding, and the first-load spinner only appears if the panel is already there
  // and still waiting — nothing inside the panel changes while it is growing.
  const [settled, setSettled] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileEntry | null>(null);
  const [modalView, setModalView] = useState<ModalView>(null);
  const [folderName, setFolderName] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const newFolderRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  const soundEnabled = useSoundSettings().enabled;
  // The panel's morph transform plus the scrim. The transform origin is the top-left
  // corner so the live rect can be read back as a layout box. The panel and everything
  // in it travel together; only the fade path (reduced motion, or no button to grow
  // from) fades the panel itself.
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const scrim = useMotionValue(0);
  const panelOpacity = useMotionValue(1);
  const running = useRef<AnimationPlaybackControlsWithThen[]>([]);
  const closingRef = useRef(false);
  const [closing, setClosing] = useState(false);

  const layoutBox = useCallback(() => {
    // `translate(x, y) scale(s)` from the top-left corner maps a box edge to x + s * edge,
    // so the width divides by the scale but the edge only loses the translation.
    const rect = panelRef.current!.getBoundingClientRect();
    const s = scale.get();
    return {
      left: rect.left - x.get(),
      top: rect.top - y.get(),
      width: rect.width / s,
      height: rect.height / s,
    };
  }, [scale, x, y]);

  /** The transform that tucks the panel into `source`, measured from the live frame. */
  const poseFrom = useCallback(
    (source: DOMRect) => {
      const box = layoutBox();
      const s = Math.min(source.width / box.width, source.height / box.height);
      // Centre the scaled box on the button's centre.
      return {
        x: source.left + source.width / 2 - (box.width * s) / 2 - box.left,
        y: source.top + source.height / 2 - (box.height * s) / 2 - box.top,
        scale: s,
      };
    },
    [layoutBox],
  );

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    running.current.forEach((controls) => controls.stop());
    // An interrupted entrance hands over from its current frame: `poseFrom` reads it.
    const source = sourceRef.current?.getBoundingClientRect();
    const to = reduce || !source ? null : poseFrom(source);
    running.current = to
      ? [
          animate(x, to.x, MORPH),
          animate(y, to.y, MORPH),
          animate(scale, to.scale, MORPH),
          animate(scrim, 0, SCRIM),
        ]
      : [animate(scrim, 0, FADE), animate(panelOpacity, 0, FADE)];
    // A stopped animation resolves too, so the parent hears the close exactly once.
    void Promise.all(running.current).then(onClose, onClose);
  }, [panelOpacity, poseFrom, reduce, scale, scrim, sourceRef, x, y, onClose]);

  // The first paint already shows the panel tucked into the folder button: writing the
  // transform here beats the paint, while a motion value set here only reaches the DOM
  // next frame. Motion then animates from the same values.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const source = sourceRef.current?.getBoundingClientRect();
    const from = !reduce && panel && source ? poseFrom(source) : null;
    if (panel && from) {
      x.set(from.x);
      y.set(from.y);
      scale.set(from.scale);
      panel.style.transform = `translate(${from.x}px, ${from.y}px) scale(${from.scale})`;
    } else if (panel) {
      panel.style.opacity = "0";
      panelOpacity.set(0);
    }
    running.current = from
      ? [
          animate(x, 0, MORPH),
          animate(y, 0, MORPH),
          animate(scale, 1, MORPH),
          animate(scrim, 1, SCRIM),
        ]
      : [animate(scrim, 1, FADE), animate(panelOpacity, 1, FADE)];
    // Only a run that was not torn down (StrictMode replays effects, a close stops the
    // controls, and stopped controls still resolve) may declare the panel settled.
    let cancelled = false;
    void Promise.all(running.current).then(() => {
      if (!cancelled) setSettled(true);
    });
    return () => {
      cancelled = true;
      running.current.forEach((controls) => controls.stop());
      running.current = [];
    };
  }, [panelOpacity, poseFrom, reduce, scale, scrim, sourceRef, x, y]);

  // The file manager behaves as a modal: focus moves in, Tab stays inside, Escape folds
  // it back into the folder button, and focus returns to that button.
  useFocusTrap(true, panelRef, { onEscape: close });

  useEffect(() => {
    loadFiles(currentPath);
  }, [deviceId, currentPath]);

  useEffect(() => {
    // Build breadcrumbs from current path
    const parts = currentPath.split("/").filter(Boolean);
    const crumbs: string[] = [];
    let path = "";
    for (const part of parts) {
      path += "/" + part;
      crumbs.push(path);
    }
    setBreadcrumbs(crumbs);
  }, [currentPath]);

  // Only the visible window of a large directory is rendered (DCIM/Camera can hold
  // thousands of entries, each row carrying a tooltip and a delete control).
  const virtualizer = useVirtualizer({
    count: files.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 10,
  });
  // A new directory starts at the top; the list element itself stays mounted.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [currentPath]);

  // A listing arrives from its side and the outgoing one leaves the opposite way; the
  // direction comes from `custom` (deeper: +1, ancestor: -1). One that lands while the
  // panel is still opening only fades in, so nothing travels inside a moving panel.
  const listVariants: Variants = {
    enter: (direction: number) => ({ opacity: 0, x: reduce ? 0 : LIST_TRAVEL * direction }),
    fade: { opacity: 0, x: 0 },
    shown: { opacity: 1, x: 0, transition: { duration: 0.18, ease: EASE_OUT } },
    exit: (direction: number) => ({
      opacity: 0,
      x: reduce ? 0 : -LIST_TRAVEL * direction,
      transition: { duration: 0.12, ease: EASE_OUT },
    }),
  };

  const deleteLabels = useMemo(
    () => ({
      delete: t("devices.fileManager.deleteFile"),
      confirm: t("devices.fileManager.confirmDelete"),
      cancel: t("common.cancel"),
      deleting: t("devices.fileManager.deleting"),
      deleted: t("devices.fileManager.deleteSuccess"),
    }),
    [t]
  );

  const loadFiles = async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await electronAPI.listDeviceFiles(deviceId, path);
      if (result.success && result.files) {
        // Sort: directories first, then files, alphabetically
        const sorted = [...result.files].sort((a, b) => {
          if (a.type === b.type) return a.name.localeCompare(b.name);
          return a.type === "directory" ? -1 : 1;
        });
        setFiles(sorted);
        setHasLoaded(true);
        // Deeper than what is on screen (entered a folder): the listing arrives from
        // the right. An ancestor (back, home, breadcrumb): from the left.
        setLoaded((current) => ({
          path,
          direction: current && depth(path) < depth(current.path) ? -1 : 1,
        }));
      } else {
        setError(result.error || t("devices.fileManager.listFailed"));
      }
    } catch (err) {
      setError(t("devices.fileManager.listFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleNavigate = (path: string) => {
    setCurrentPath(path);
    setSelectedFile(null);
  };

  const handleNavigateUp = () => {
    const parts = currentPath.split("/").filter(Boolean);
    if (parts.length > 0) {
      parts.pop();
      const newPath = parts.length === 0 ? "/" : "/" + parts.join("/");
      handleNavigate(newPath);
    }
  };

  const handleDownload = async () => {
    if (!selectedFile || selectedFile.type === "directory") return;

    setLoading(true);
    try {
      const result = await electronAPI.selectFolder(currentPath);
      if (result.success && result.path) {
        const downloadResult = await electronAPI.downloadDeviceFile(
          deviceId,
          selectedFile.path,
          result.path
        );
        if (downloadResult.success) {
          showSuccess(t("devices.fileManager.downloadSuccess", { name: selectedFile.name }));
        } else {
          setError(downloadResult.error || t("devices.fileManager.downloadFailed"));
        }
      }
    } catch (err) {
      setError(t("devices.fileManager.downloadFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async () => {
    setLoading(true);
    try {
      const result = await electronAPI.selectFile({
        title: t("devices.fileManager.selectFile"),
      });
      if (result.success && result.path) {
        const fileName = result.path.split("/").pop();
        const targetPath = `${currentPath}/${fileName}`;
        const uploadResult = await electronAPI.uploadFileToDevice(
          deviceId,
          result.path,
          targetPath
        );
        if (uploadResult.success) {
          showSuccess(t("devices.fileManager.uploadSuccess", { name: fileName }));
          loadFiles(currentPath);
        } else {
          setError(uploadResult.error || t("devices.fileManager.uploadFailed"));
        }
      }
    } catch (err) {
      setError(t("devices.fileManager.uploadFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (file: FileEntry) => {
    const result = await electronAPI
      .deleteDeviceFile(deviceId, file.path)
      .catch(() => null);

    if (!result || !result.success) {
      setError(result?.error || t("devices.fileManager.deleteFailed"));
      throw new Error("delete failed");
    }

    showSuccess(t("devices.fileManager.deleteSuccess"));
    setSelectedFile((current) => (current?.path === file.path ? null : current));
    loadFiles(currentPath);
  };

  const handleCreateFolder = async () => {
    const name = folderName.trim();
    if (!name) return;

    const newPath = `${currentPath}/${name}`;
    setModalView(null);
    setLoading(true);
    try {
      const result = await electronAPI.createDeviceFolder(deviceId, newPath);
      if (result.success) {
        showSuccess(t("devices.fileManager.createFolderSuccess"));
        loadFiles(currentPath);
      } else {
        setError(result.error || t("devices.fileManager.createFolderFailed"));
      }
    } catch (err) {
      setError(t("devices.fileManager.createFolderFailed"));
    } finally {
      setLoading(false);
    }
  };

  const openCreateFolder = () => {
    setFolderName("");
    setModalView("create-folder");
  };

  return (
    <>
      <motion.div
        style={{ opacity: scrim }}
        inert={closing}
        onClick={close}
        className={cn(
          "fixed inset-0 z-50 flex items-center justify-center bg-background/60 p-6 backdrop-blur-sm",
          closing && "pointer-events-none",
        )}
      >
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
          style={{ x, y, scale, opacity: panelOpacity, transformOrigin: "0 0" }}
          className="flex h-[min(720px,90vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl outline-none"
        >
          <div className="flex min-h-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
            <div className="flex min-w-0 items-center gap-2">
              <Folder size={16} className="shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <h2 id={titleId} className="truncate text-base font-medium">
                  {t("devices.fileManager.title", { device: deviceName })}
                </h2>
                <p className="truncate text-xs text-muted-foreground">{deviceName}</p>
              </div>
            </div>
            <Tooltip content={t("common.close")} asLabel>
              <Button variant="ghost" size="icon" onClick={close}>
                <X size={18} />
              </Button>
            </Tooltip>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
            <Tooltip content={t("devices.fileManager.goUp")} asLabel>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNavigateUp}
                disabled={currentPath === "/"}
              >
                <ArrowLeft size={16} />
              </Button>
            </Tooltip>
            <Tooltip content={t("devices.fileManager.refresh")} asLabel>
              <Button
                variant="outline"
                size="icon"
                onClick={() => loadFiles(currentPath)}
                disabled={loading}
              >
                <RefreshCw size={16} />
              </Button>
            </Tooltip>
            <Tooltip content={t("devices.fileManager.goHome")} asLabel>
              <Button
                variant="outline"
                size="icon"
                onClick={() => handleNavigate("/sdcard")}
              >
                <Home size={16} />
              </Button>
            </Tooltip>
            <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
            <Tooltip content={t("devices.fileManager.uploadFile")} asLabel>
              <Button
                variant="outline"
                size="icon"
                onClick={handleUpload}
                disabled={loading}
              >
                <Upload size={16} />
              </Button>
            </Tooltip>
            <Tooltip content={t("devices.fileManager.createFolder")} asLabel>
              <Button
                ref={newFolderRef}
                variant="outline"
                size="icon"
                onClick={openCreateFolder}
                disabled={loading}
              >
                <FolderPlus size={16} />
              </Button>
            </Tooltip>
            <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
            <Tooltip content={t("devices.fileManager.downloadFile")} asLabel>
              <Button
                variant="outline"
                size="icon"
                onClick={handleDownload}
                disabled={!selectedFile || selectedFile.type === "directory" || loading}
              >
                <Download size={16} />
              </Button>
            </Tooltip>
          </div>

          {/* Breadcrumb */}
          <div className="flex items-center gap-1 overflow-x-auto px-6 py-2 text-sm text-muted-foreground">
            <button
              type="button"
              onClick={() => handleNavigate("/")}
              aria-label={t("devices.fileManager.goHome")}
              className="shrink-0 rounded-full px-2 py-1 hover:bg-muted hover:text-foreground"
            >
              <Home size={14} />
            </button>
            {breadcrumbs.map((path, index) => (
              <Fragment key={path}>
                <ChevronRight size={14} className="shrink-0" />
                <button
                  type="button"
                  onClick={() => handleNavigate(path)}
                  className={cn(
                    "shrink-0 rounded-full px-2 py-1 hover:bg-muted hover:text-foreground",
                    index === breadcrumbs.length - 1 && "text-foreground"
                  )}
                >
                  {formatPath(path)}
                </button>
              </Fragment>
            ))}
            {loading && hasLoaded ? (
              <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                <Loader size={14} label={t("devices.fileManager.loading")} />
              </span>
            ) : null}
          </div>

          {/* Error message */}
          {error && (
            <div
              role="alert"
              className="mx-6 mt-3 flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <span className="min-w-0 break-words">{error}</span>
              <Button
                variant="ghost"
                size="icon"
                className="-my-1 h-6 w-6 shrink-0 text-destructive hover:bg-destructive/15 hover:text-destructive"
                onClick={() => setError(null)}
                aria-label={t("common.close")}
              >
                <X size={14} />
              </Button>
            </div>
          )}

          {/* File list: the scroll container stays mounted while a navigation loads and
              the old listing stays on screen until the new one has arrived; only the very
              first load shows a centred spinner. `relative` anchors the listing popped out
              of flow while it exits. */}
          <div
            ref={scrollRef}
            className="relative min-h-0 flex-1 overflow-y-auto"
            aria-busy={loading || undefined}
          >
            <AnimatePresence initial={false} mode="popLayout" custom={loaded?.direction ?? 1}>
              <motion.div
                key={loaded?.path ?? "loading"}
                custom={loaded?.direction ?? 1}
                variants={listVariants}
                initial={settled ? "enter" : "fade"}
                animate="shown"
                exit="exit"
              >
                <PresenceGate>
                  {({ isPresent }) => (
                    // An exiting listing is still on screen for a moment; it must not
                    // take focus or clicks.
                    <div inert={!isPresent}>
                      {!hasLoaded && loading ? (
                        // Nothing to show until the panel has finished opening: a
                        // spinner popping in mid-morph reads as a jump.
                        settled ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.15, ease: EASE_OUT }}
                            className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground"
                          >
                            <Loader size={24} label={t("devices.fileManager.loading")} />
                            <span>{t("devices.fileManager.loading")}</span>
                          </motion.div>
                        ) : (
                          <div className="py-16" />
                        )
                      ) : files.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
                          <Folder size={48} strokeWidth={1.2} className="opacity-60" />
                          <span className="text-sm">{t("devices.fileManager.empty")}</span>
                        </div>
                      ) : (
                        <div role="list" className="relative py-1" style={{ height: virtualizer.getTotalSize() }}>
                          {virtualizer.getVirtualItems().map((virtualRow) => {
                            const file = files[virtualRow.index];
                            return (
                              <div
                                key={file.path}
                                className="absolute left-0 top-0 w-full"
                                style={{ height: ROW_HEIGHT, transform: `translateY(${virtualRow.start}px)` }}
                              >
                                <FileRow
                                  file={file}
                                  selected={selectedFile?.path === file.path}
                                  locale={i18n.language}
                                  disabled={loading}
                                  sound={soundEnabled}
                                  onSelect={setSelectedFile}
                                  onOpen={(entry) => {
                                    if (entry.type === "directory") handleNavigate(entry.path);
                                  }}
                                  onDelete={handleDelete}
                                  labels={deleteLabels}
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </PresenceGate>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-4 border-t border-border px-6 py-3 text-xs text-muted-foreground">
            <span className="truncate">
              {t("devices.fileManager.currentPath")}: {currentPath}
            </span>
            <span className="shrink-0">
              {files.length} {t("devices.fileManager.items")}
            </span>
          </div>
          </div>
        </motion.div>
      </motion.div>

      {/* New-folder confirmation replaces the old native prompt */}
      <MorphingModal
        viewId={modalView}
        onClose={() => setModalView(null)}
        placement="center"
        ariaLabel={t("devices.fileManager.createFolder")}
        sourceRef={newFolderRef}
      >
        {modalView === "create-folder" ? (
          <div className="flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-medium text-foreground">
                {t("devices.fileManager.createFolder")}
              </h2>
              <button
                type="button"
                aria-label={t("common.close")}
                onClick={() => setModalView(null)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06]"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              {t("devices.fileManager.createFolderDesc")}
            </p>
            <Input
              className="mt-4"
              label={t("devices.fileManager.enterFolderName")}
              value={folderName}
              onChange={setFolderName}
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "Enter") handleCreateFolder();
              }}
            />
            <div className="mt-5 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1 h-10"
                onClick={() => setModalView(null)}
              >
                {t("common.cancel")}
              </Button>
              <Button
                variant="primary"
                className="flex-1 h-10"
                onClick={handleCreateFolder}
                disabled={!folderName.trim()}
              >
                {t("common.ok")}
              </Button>
            </div>
          </div>
        ) : null}
      </MorphingModal>
    </>
  );
}
