import { useState, useEffect, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { languages } from "../i18n";
import {
  Globe,
  Minus,
  Square,
  X,
  PanelLeftOpen,
  PanelLeftClose,
  Volume2,
  VolumeX,
} from "lucide-react";
import { electronAPI } from "../utils/electron";
import { useUiSounds } from "../lib/ui-sounds";
import { Button } from "@/components/motion/button/base";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { Tooltip } from "@/components/motion/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/motion/dropdown-menu";
import appIcon from "../assets/icon.png";

interface TitleBarProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  /** Receives the close button so the close-confirm dialog can grow out of it. */
  closeButtonRef?: Ref<HTMLButtonElement>;
}

export default function TitleBar({ sidebarCollapsed, onToggleSidebar, closeButtonRef }: TitleBarProps) {
  const { t, i18n } = useTranslation();
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [soundsEnabled, toggleSounds] = useUiSounds();

  const currentLanguage =
    languages.find((lang) => lang.code === i18n.language) || languages[0];

  const changeLanguage = (langCode: string) => {
    i18n.changeLanguage(langCode);
    localStorage.setItem("language", langCode);
    
    // Notify main process to update tray
    if (typeof electronAPI.notifyLanguageChange === "function") {
      electronAPI.notifyLanguageChange(langCode);
    }
    // Use window.trayUtils
    if (typeof (window as any).trayUtils !== "undefined") {
      (window as any).trayUtils.setTranslations((window as any).trayUtils.getTranslations());
    }
    
    // Also send translations to main process for tray
    sendTrayTranslations();
    
    setShowLanguageMenu(false);
  };

  // Send tray translations to main process
  const sendTrayTranslations = () => {
    const translations: Record<string, { showWindow: string; quit: string; tooltip: string }> = {};
    for (const lang of languages) {
      translations[lang.code] = {
        showWindow: i18n.t("tray.showWindow", { lng: lang.code }),
        quit: i18n.t("tray.quit", { lng: lang.code }),
        tooltip: i18n.t("app.name", { lng: lang.code }) + " - " + i18n.t("tray.mirroring", { lng: lang.code }),
      };
    }
    // Fallback for tooltip
    translations["zh-CN"].tooltip = "iScrcpy - Android 投屏工具";
    translations["en-US"].tooltip = "iScrcpy - Android Screen Mirroring";
    
    // Use window.trayUtils which is exposed by preload
    if (typeof (window as any).trayUtils !== "undefined") {
      (window as any).trayUtils.setTranslations(translations);
    }
  };

  // Send tray translations to main process on mount and language change
  useEffect(() => {
    sendTrayTranslations();
  }, [i18n.language]);

  const minimize = () => electronAPI.windowMinimize();
  const maximize = () => electronAPI.windowMaximize();
  const close = () => electronAPI.windowClose();

  return (
    <header className="flex h-10 shrink-0 items-center justify-between border-b border-border bg-background px-3 [-webkit-app-region:drag]">
      <div className="flex items-center gap-2">
        {/* The logo stays in place; the collapse glyph fades in over it on
            hover/focus so both share one target (ZCode-style). */}
        <button
          type="button"
          aria-label={sidebarCollapsed ? t("sidebar.expand") : t("sidebar.collapse")}
          onClick={onToggleSidebar}
          className="group relative inline-flex h-8 w-8 items-center justify-center rounded-full [-webkit-app-region:no-drag] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img
            src={appIcon}
            alt=""
            className="h-5 w-5 transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0"
          />
          {sidebarCollapsed ? (
            <PanelLeftOpen
              aria-hidden="true"
              className="absolute inset-0 m-auto h-4 w-4 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          ) : (
            <PanelLeftClose
              aria-hidden="true"
              className="absolute inset-0 m-auto h-4 w-4 text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          )}
        </button>
        <span className="text-sm font-medium">iScrcpy</span>
      </div>
      <div className="flex items-center gap-1">
        <Tooltip content={t("titlebar.sounds")} side="bottom">
          <button
            type="button"
            aria-label={t("titlebar.sounds")}
            aria-pressed={soundsEnabled}
            onClick={toggleSounds}
            className="[-webkit-app-region:no-drag] inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {soundsEnabled ? (
              <Volume2 aria-hidden="true" className="h-4 w-4" />
            ) : (
              <VolumeX aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </Tooltip>
        <Tooltip content={t("titlebar.theme")} side="bottom">
          <ThemeToggle
            variant="circle"
            start="top-right"
            className="[-webkit-app-region:no-drag] inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            iconClassName="h-4 w-4"
            labels={{
              switchToLight: t("titlebar.theme"),
              switchToDark: t("titlebar.theme"),
            }}
          />
        </Tooltip>
        <DropdownMenu open={showLanguageMenu} onOpenChange={setShowLanguageMenu}>
          {/* DropdownMenuTrigger and Tooltip both clone a ref onto their child,
              so the tooltip anchors to a wrapper span instead. */}
          <Tooltip content={t("statusBar.language")} side="bottom">
            <span className="inline-flex">
              <DropdownMenuTrigger>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`${t("statusBar.language")}: ${currentLanguage.nativeName}`}
                  className="[-webkit-app-region:no-drag]"
                >
                  <Globe size={14} />
                  <span>{currentLanguage.nativeName}</span>
                </Button>
              </DropdownMenuTrigger>
            </span>
          </Tooltip>
          <DropdownMenuContent
            align="end"
            side="bottom"
            className="min-w-44 rounded-xl"
          >
            <DropdownMenuRadioGroup
              value={i18n.language}
              onValueChange={changeLanguage}
            >
              {languages.map((lang) => (
                <DropdownMenuRadioItem
                  key={lang.code}
                  value={lang.code}
                  closeOnSelect
                >
                  <span className="flex flex-col">
                    <span className="text-sm">{lang.nativeName}</span>
                    <span className="text-xs text-muted-foreground">
                      {lang.name}
                    </span>
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip content={t("titlebar.minimize")} side="bottom">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("titlebar.minimize")}
            onClick={minimize}
            className="[-webkit-app-region:no-drag]"
          >
            <Minus size={14} />
          </Button>
        </Tooltip>
        <Tooltip content={t("titlebar.maximize")} side="bottom">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("titlebar.maximize")}
            onClick={maximize}
            className="[-webkit-app-region:no-drag]"
          >
            <Square size={12} />
          </Button>
        </Tooltip>
        <Tooltip content={t("titlebar.close")} side="bottom">
          <Button
            ref={closeButtonRef}
            variant="ghost"
            size="icon"
            aria-label={t("titlebar.close")}
            onClick={close}
            className="[-webkit-app-region:no-drag] hover:bg-destructive/15 hover:text-destructive"
          >
            <X size={14} />
          </Button>
        </Tooltip>
      </div>
    </header>
  );
}
