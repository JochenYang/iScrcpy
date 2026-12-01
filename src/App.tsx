import { useCallback, useState, useEffect, type ReactNode } from "react";
import TitleBar from "./components/TitleBar";
import Sidebar, { SidebarInset } from "./components/Sidebar";
import DevicePage from "./pages/DevicePage";
import DisplayPage from "./pages/DisplayPage";
import EncodingPage from "./pages/EncodingPage";
import ServerPage from "./pages/ServerPage";
import LogsPage from "./pages/LogsPage";
import AboutPage from "./pages/AboutPage";
import CloseConfirmDialog from "./components/CloseConfirmDialog";
import { ToastHost } from "./components/ToastHost";
import { electronAPI } from "./utils/electron";
import { useDeviceEvents } from "./hooks/useDeviceEvents";
import "./i18n"; // Initialize i18n

export type TabType = "devices" | "display" | "encoding" | "server" | "settings" | "about";

const TABS: ReadonlyArray<{ id: TabType; render: () => ReactNode }> = [
  { id: "devices", render: () => <DevicePage /> },
  { id: "display", render: () => <DisplayPage /> },
  { id: "encoding", render: () => <EncodingPage /> },
  { id: "server", render: () => <ServerPage /> },
  { id: "settings", render: () => <LogsPage /> },
  { id: "about", render: () => <AboutPage /> },
];

/**
 * Mount a page once and keep it: switching tabs then only toggles `hidden`, which costs
 * nothing. Mounting the settings pages is expensive (DisplayPage alone is ~90 ms because
 * of ~150 beUI/motion nodes), and paying that on every click read as a stutter.
 * Unvisited pages are pre-mounted during idle time after startup so the first click is
 * instant too; pages keep their state (scroll, half-edited inputs) across switches.
 */
function useKeepAliveTabs(activeTab: TabType) {
  const [mounted, setMounted] = useState<ReadonlySet<TabType>>(() => new Set(["devices"]));

  useEffect(() => {
    setMounted((current) => (current.has(activeTab) ? current : new Set(current).add(activeTab)));
  }, [activeTab]);

  useEffect(() => {
    const hasIdle = typeof window.requestIdleCallback === "function";
    const mount = (id: TabType) => setMounted((current) => new Set(current).add(id));
    const handles = TABS.filter((tab) => tab.id !== "devices").map((tab, index) =>
      hasIdle
        ? window.requestIdleCallback(() => mount(tab.id), { timeout: 3000 + index * 500 })
        : window.setTimeout(() => mount(tab.id), 500 + index * 200),
    );
    return () => {
      handles.forEach((handle) =>
        hasIdle ? window.cancelIdleCallback?.(handle) : window.clearTimeout(handle),
      );
    };
  }, []);

  return mounted;
}

function App() {
  const [activeTab, setActiveTab] = useState<TabType>("devices");
  const mountedTabs = useKeepAliveTabs(activeTab);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [isQuitting, setIsQuitting] = useState(false);
  // The toggle lives in the title bar, so the shell owns the width state.
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    return saved === null ? true : saved === "true";
  });

  useEffect(() => {
    localStorage.setItem("sidebar-collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((current) => !current);
  }, []);

  // Device lifecycle IPC listeners live at app level so tab switches don't drop them.
  useDeviceEvents();

  useEffect(() => {
    // Listen for close confirmation request from main process
    electronAPI.onShowCloseConfirm(() => {
      setShowCloseConfirm(true);
    });

    // Listen for quit animation request from main process
    electronAPI.onQuitAnimation(() => {
      setIsQuitting(true);
    });

    return () => {
      electronAPI.removeCloseConfirmListener();
      electronAPI.removeQuitAnimationListener();
    };
  }, []);

  const handleCloseConfirm = async (action: "minimize" | "quit" | "cancel") => {
    if (action === "quit") {
      setIsQuitting(true);
      try {
        await electronAPI.quitApp();
      } catch (error) {
        console.error("Failed to quit app:", error);
        setIsQuitting(false);
        setShowCloseConfirm(false);
      }
    } else if (action === "minimize") {
      setShowCloseConfirm(false);
      electronAPI.sendCloseConfirmResult({ minimizeToTray: true });
    } else {
      setShowCloseConfirm(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <TitleBar
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={toggleSidebar}
      />
      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          collapsed={sidebarCollapsed}
          onCollapsedChange={setSidebarCollapsed}
        />
        <SidebarInset>
          {TABS.filter((tab) => mountedTabs.has(tab.id)).map((tab) => (
            <div key={tab.id} hidden={tab.id !== activeTab}>
              {tab.render()}
            </div>
          ))}
        </SidebarInset>
      </div>
      <CloseConfirmDialog
        open={showCloseConfirm}
        onClose={() => handleCloseConfirm("cancel")}
        onMinimizeToTray={() => handleCloseConfirm("minimize")}
        onQuit={() => handleCloseConfirm("quit")}
        isQuitting={isQuitting}
      />
      <ToastHost />
    </div>
  );
}

export default App;
