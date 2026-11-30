import { useCallback, useState, useEffect } from "react";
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

function App() {
  const [activeTab, setActiveTab] = useState<TabType>("devices");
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

  const renderContent = () => {
    switch (activeTab) {
      case "devices":
        return <DevicePage />;
      case "display":
        return <DisplayPage />;
      case "encoding":
        return <EncodingPage />;
      case "server":
        return <ServerPage />;
      case "settings":
        return <LogsPage />;
      case "about":
        return <AboutPage />;
      default:
        return <DevicePage />;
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
        <SidebarInset>{renderContent()}</SidebarInset>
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
