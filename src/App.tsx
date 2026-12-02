import { memo, useCallback, useMemo, useRef, useState, useEffect, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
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
import { EASE_OUT } from "@/lib/ease";
import "./i18n"; // Initialize i18n

export type TabType = "devices" | "display" | "encoding" | "server" | "settings" | "about";

/** Minimum time the startup splash stays on screen, measured from page load (ms). */
const MIN_SPLASH_MS = 3000;

/**
 * A kept-alive page renders once; a switch only flips `hidden`. Without the memo the
 * page element is recreated on every App render, so React re-renders every mounted
 * page per switch (~190 ms of jsxDEV work under the React dev build, ~140 ms to the
 * first frame).
 *
 * The shown page enters from the sidebar's side; the hidden one leaves at once, so
 * two pages never share the scroll area and nothing remounts for an exit.
 */
const TabPanel = memo(function TabPanel({
  render,
  active,
}: {
  render: () => ReactNode;
  active: boolean;
}) {
  const content = useMemo(() => render(), [render]);
  const reduce = useReducedMotion();
  return (
    <motion.div
      hidden={!active}
      initial={false}
      animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: reduce ? 0 : -8 }}
      // A hidden page parks at the entrance values with no transition, so the next
      // show starts from them; reduced motion keeps only a short fade.
      transition={active ? { duration: reduce ? 0.15 : 0.18, ease: EASE_OUT } : { duration: 0 }}
    >
      {content}
    </motion.div>
  );
});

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
  // The close-confirm dialog grows out of the title bar's close button.
  const closeButtonRef = useRef<HTMLButtonElement>(null);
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

  // The window opens on the static splash in index.html; once this first commit is on
  // screen, fade the app in and the splash out, then drop the splash from the DOM.
  // The splash stays for at least MIN_SPLASH_MS after page load so its entrance
  // (wordmark, then logo) is readable even when the app mounts instantly.
  // StrictMode's second run is harmless (the class is idempotent, timers are cleared).
  useEffect(() => {
    const wait = Math.max(0, MIN_SPLASH_MS - performance.now());
    const revealTimer = setTimeout(() => document.documentElement.classList.add("app-ready"), wait);
    const cleanupTimer = setTimeout(() => document.getElementById("splash")?.remove(), wait + 600);
    return () => {
      clearTimeout(revealTimer);
      clearTimeout(cleanupTimer);
    };
  }, []);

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
        closeButtonRef={closeButtonRef}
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
            <TabPanel key={tab.id} render={tab.render} active={tab.id === activeTab} />
          ))}
        </SidebarInset>
      </div>
      <CloseConfirmDialog
        open={showCloseConfirm}
        onClose={() => handleCloseConfirm("cancel")}
        onMinimizeToTray={() => handleCloseConfirm("minimize")}
        onQuit={() => handleCloseConfirm("quit")}
        isQuitting={isQuitting}
        sourceRef={closeButtonRef}
      />
      <ToastHost />
    </div>
  );
}

export default App;
