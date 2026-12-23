import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bot,
  ChartNoAxesCombined,
  FilePlus2,
  FlaskConical,
  History,
  Info,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const NAV_ITEMS = [
  { title: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
  { title: "New Claim Analysis", to: "/", icon: FilePlus2 },
  { title: "Claims", to: "/claims", icon: History },
  { title: "Claims History", to: "/history", icon: History },
  { title: "Claims Assistant", to: "/assistant", icon: Bot },
  { title: "Outcomes", to: "/insights", icon: ChartNoAxesCombined },
  { title: "About ClaimIQ", to: "/about", icon: Info },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4">
        <Link
          to="/"
          onClick={() => setOpenMobile(false)}
          className="flex items-center gap-3 rounded-lg outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground group-data-[collapsible=icon]:size-8">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block text-base font-semibold leading-tight text-sidebar-accent-foreground">
              ClaimIQ
            </span>
            <span className="block truncate text-xs text-sidebar-foreground/70">
              Claims Intelligence
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/60">Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.to}
                    tooltip={item.title}
                    className="h-10 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                  >
                    <Link to={item.to} onClick={() => setOpenMobile(false)}>
                      <item.icon aria-hidden="true" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-3 border-t border-sidebar-border p-3 group-data-[collapsible=icon]:hidden">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="relative flex size-2.5 shrink-0">
            <span className="size-2.5 rounded-full bg-brand ring-2 ring-brand/30" />
          </span>
          <span className="min-w-0">
            <span className="block font-medium text-sidebar-accent-foreground">
              Enterprise AI integration
            </span>
            <span className="block truncate text-sidebar-foreground/70">
              Backend-managed · on-demand analysis
            </span>
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent px-2.5 py-2 text-xs font-medium text-sidebar-accent-foreground">
          <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
          Demo Environment
        </div>
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
            CA
          </span>
          <span className="min-w-0 text-xs">
            <span className="block text-sidebar-foreground/70">User role</span>
            <span className="block font-medium text-sidebar-accent-foreground">
              Claims Adjuster
            </span>
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
