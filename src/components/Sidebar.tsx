import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TabType } from "../App";
import {
  Smartphone,
  Monitor,
  Code2,
  Server,
  ScrollText,
  Info,
} from "lucide-react";
import {
  AnimatedSidebar,
  AnimatedSidebarContent,
  AnimatedSidebarGroup,
  AnimatedSidebarGroupContent,
  AnimatedSidebarInset,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarProvider,
} from "@/components/motion/animated-sidebar";
import { Tooltip } from "@/components/motion/tooltip";

interface SidebarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  /** Width state is owned by the shell; the toggle lives in the title bar. */
  collapsed: boolean;
  /** Called with the next collapsed state, from Ctrl/Cmd+B or the title bar. */
  onCollapsedChange: (collapsed: boolean) => void;
}

export default function Sidebar({
  activeTab,
  onTabChange,
  collapsed,
  onCollapsedChange,
}: SidebarProps) {
  const { t } = useTranslation();

  const navItems = [
    { id: "devices" as TabType, label: t("sidebar.devices"), icon: Smartphone },
    { id: "display" as TabType, label: t("sidebar.display"), icon: Monitor },
    { id: "encoding" as TabType, label: t("sidebar.encoding"), icon: Code2 },
    { id: "server" as TabType, label: t("sidebar.server"), icon: Server },
    { id: "settings" as TabType, label: t("sidebar.settings"), icon: ScrollText },
    { id: "about" as TabType, label: t("sidebar.about"), icon: Info },
  ];

  return (
    <AnimatedSidebarProvider
      open={!collapsed}
      onOpenChange={(open) => onCollapsedChange(!open)}
      style={{ "--sidebar-width": "12rem", "--sidebar-width-icon": "4rem" } as CSSProperties}
      // The provider only needs to exist for context; it must not add a box
      // around the rail or the inset, so it shrinks to the rail's width.
      className="h-full min-h-0 w-auto shrink-0"
    >
      <AnimatedSidebar
        collapsible="icon"
        ariaLabel={t("sidebar.navLabel")}
        className="h-full"
        panelClassName="h-full"
      >
        <AnimatedSidebarContent>
          <AnimatedSidebarGroup>
            <AnimatedSidebarGroupContent>
              <AnimatedSidebarMenu>
                {navItems.map((item) => (
                  <AnimatedSidebarMenuItem key={item.id}>
                    {/* Tooltip clones a ref onto its child; the span keeps the
                        menu button's own ref and event handlers intact. */}
                    <Tooltip
                      content={item.label}
                      side="right"
                      disabled={!collapsed}
                    >
                      <span className="flex">
                        <AnimatedSidebarMenuButton
                          isActive={activeTab === item.id}
                          icon={<item.icon className="size-4" />}
                          onSelect={() => onTabChange(item.id)}
                        >
                          {item.label}
                        </AnimatedSidebarMenuButton>
                      </span>
                    </Tooltip>
                  </AnimatedSidebarMenuItem>
                ))}
              </AnimatedSidebarMenu>
            </AnimatedSidebarGroupContent>
          </AnimatedSidebarGroup>
        </AnimatedSidebarContent>
      </AnimatedSidebar>
    </AnimatedSidebarProvider>
  );
}

interface SidebarInsetProps {
  children: ReactNode;
}

/** Main content column beside the rail. `AnimatedSidebarInset` is already a
 *  `<main>`, so the scrolling region inside it is a div, not a second main. */
export function SidebarInset({ children }: SidebarInsetProps) {
  return (
    <AnimatedSidebarInset className="min-h-0">
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </AnimatedSidebarInset>
  );
}
