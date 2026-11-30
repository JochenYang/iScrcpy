import { Fragment, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion, useReducedMotion } from "motion/react";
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
import { EASE_OUT } from "@/lib/ease";
import { useFocusTrap } from "@/lib/hooks/use-focus-trap";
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
}

type ModalView = "create-folder" | null;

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

export default function FileManager({ deviceId, deviceName, onClose }: FileManagerProps) {
  const { t, i18n } = useTranslation();
  const [currentPath, setCurrentPath] = useState("/sdcard");
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileEntry | null>(null);
  const [modalView, setModalView] = useState<ModalView>(null);
  const [folderName, setFolderName] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduce = useReducedMotion();
  const soundEnabled = useSoundSettings().enabled;

  // The file manager behaves as a modal: focus moves in, Tab stays inside,
  // Escape closes, and focus returns to the device card that opened it.
  useFocusTrap(true, panelRef, { onEscape: onClose });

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
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: EASE_OUT }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 p-6 backdrop-blur-sm"
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
          className="flex h-[min(720px,90vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl outline-none"
        >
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
              <Button variant="ghost" size="icon" onClick={onClose}>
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

          {/* File list */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex flex-col items-center gap-3 py-16 text-sm text-muted-foreground">
                <Loader size={24} label={t("devices.fileManager.loading")} />
                <span>{t("devices.fileManager.loading")}</span>
              </div>
            ) : files.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
                <Folder size={48} strokeWidth={1.2} className="opacity-60" />
                <span className="text-sm">{t("devices.fileManager.empty")}</span>
              </div>
            ) : (
              <div role="list" className="py-1">
                {files.map((file) => {
                  const selected = selectedFile?.path === file.path;
                  return (
                    <div
                      key={file.path}
                      role="listitem"
                      className={cn(
                        "flex items-center gap-2 px-6 py-1.5 text-sm hover:bg-muted",
                        selected && "bg-primary/10"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedFile(file)}
                        onDoubleClick={() => {
                          if (file.type === "directory") {
                            handleNavigate(file.path);
                          }
                        }}
                        aria-current={selected ? "true" : undefined}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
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
                        <Tooltip
                          content={new Date(file.modified).toLocaleString(i18n.language)}
                          side="top"
                        >
                          <span className="w-24 shrink-0 truncate text-right text-xs text-muted-foreground tabular-nums">
                            {formatModified(file.modified, i18n.language)}
                          </span>
                        </Tooltip>
                      </button>
                      <DeleteButton
                        onDelete={() => handleDelete(file)}
                        disabled={loading}
                        sound={soundEnabled}
                        labels={{
                          delete: t("devices.fileManager.deleteFile"),
                          confirm: t("devices.fileManager.confirmDelete"),
                          cancel: t("common.cancel"),
                          deleting: t("devices.fileManager.deleting"),
                          deleted: t("devices.fileManager.deleteSuccess"),
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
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

      {/* New-folder confirmation replaces the old native prompt */}
      <MorphingModal
        viewId={modalView}
        onClose={() => setModalView(null)}
        placement="center"
        ariaLabel={t("devices.fileManager.createFolder")}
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
